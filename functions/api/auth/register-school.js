import { json, authenticatedSession, appendCookies, assertSameOrigin } from "../../_shared/supabase.js";

export async function onRequestPost({ request, env }) {
  try { assertSameOrigin(request); } catch (error) { return json({ error: error.message }, 403); }
  const session = await authenticatedSession(request, env);
  if (!session.user) return appendCookies(json({ error: "Inicie sessão novamente." }, 401), session.cookies);
  const school = session.user.user_metadata?.school_registration;
  if (!school || typeof school !== "object") return appendCookies(json({ error: "Não existe um registo de instituição pendente nesta conta." }, 400), session.cookies);
  const legalName = String(school.legal_name || "").trim();
  const institutionType = String(school.institution_type || "school");
  const country = String(school.country_code || "AO").toUpperCase();
  const currency = String(school.currency_code || "AOA").toUpperCase();
  if (legalName.length < 3 || !["school","college","university","institute","training_center","academy","other"].includes(institutionType) || !/^[A-Z]{2}$/.test(country) || !/^[A-Z]{3}$/.test(currency)) {
    return appendCookies(json({ error: "Os dados guardados para a instituição são inválidos." }, 400), session.cookies);
  }
  const response = await fetch(`${session.config.url}/rest/v1/rpc/register_school`, {
    method: "POST",
    headers: { apikey: session.config.key, Authorization: `Bearer ${session.accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({
      p_legal_name: legalName, p_trade_name: school.trade_name || null,
      p_institution_type: institutionType, p_tax_number: school.tax_number || null,
      p_country_code: country, p_locale: school.locale || "pt-AO",
      p_currency_code: currency, p_timezone: school.timezone || "Africa/Luanda"
    })
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) return appendCookies(json({ error: "Não foi possível concluir o registo da instituição. " + (result?.message || "") }, 400), session.cookies);
  return appendCookies(json({ success: true, tenant_id: result }), session.cookies);
}
