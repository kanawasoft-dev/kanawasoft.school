import { json, envConfig, cookieHeaders, appendCookies, assertSameOrigin, readJson } from "../../_shared/supabase.js";

function cleanSchool(input) {
  const legal_name = String(input.legal_name || "").trim();
  const trade_name = String(input.trade_name || "").trim();
  const institution_type = String(input.institution_type || "school");
  const tax_number = String(input.tax_number || "").trim();
  const country_code = String(input.country_code || "AO").trim().toUpperCase();
  const locale = String(input.locale || "pt-AO").trim();
  const currency_code = String(input.currency_code || "AOA").trim().toUpperCase();
  const timezone = String(input.timezone || "Africa/Luanda").trim();
  if (legal_name.length < 3 || legal_name.length > 180) throw new Error("Indique o nome legal da instituição.");
  if (!["school","college","university","institute","training_center","academy","other"].includes(institution_type)) throw new Error("Tipo de instituição inválido.");
  if (!/^[A-Z]{2}$/.test(country_code) || !/^[A-Z]{3}$/.test(currency_code)) throw new Error("País ou moeda inválidos.");
  return { legal_name, trade_name, institution_type, tax_number, country_code, locale, currency_code, timezone };
}

export async function onRequestPost({ request, env }) {
  try {
    assertSameOrigin(request);
    const body = await readJson(request, 24 * 1024);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
      return json({ error: "Use um email válido e uma palavra-passe com pelo menos 10 caracteres." }, 400);
    }
    const school = cleanSchool(body.school || {});
    const config = envConfig(env);
    const signup = await fetch(`${config.url}/auth/v1/signup`, {
      method: "POST",
      headers: { apikey: config.key, "content-type": "application/json" },
      body: JSON.stringify({ email, password, data: { school_registration: school } })
    });
    const result = await signup.json().catch(() => ({}));
    if (!signup.ok) return json({ error: "Não foi possível criar a conta. Verifique o email ou tente iniciar sessão se já estiver registado." }, 400);
    if (!result.access_token || !result.user?.id) {
      return json({ success: true, confirmation_required: true, message: "Conta criada. Confirme o email enviado pelo Supabase e depois entre para concluir o registo da instituição." }, 201);
    }
    const rpc = await fetch(`${config.url}/rest/v1/rpc/register_school`, {
      method: "POST",
      headers: { apikey: config.key, Authorization: `Bearer ${result.access_token}`, "content-type": "application/json" },
      body: JSON.stringify({
        p_legal_name: school.legal_name, p_trade_name: school.trade_name || null,
        p_institution_type: school.institution_type, p_tax_number: school.tax_number || null,
        p_country_code: school.country_code, p_locale: school.locale,
        p_currency_code: school.currency_code, p_timezone: school.timezone
      })
    });
    if (!rpc.ok) return json({ success: true, confirmation_required: true, message: "Conta criada. Confirme o email e entre para concluir o registo da instituição." }, 201);
    const tenantId = await rpc.json();
    return appendCookies(json({ success: true, confirmation_required: false, user: result.user, tenant_id: tenantId }), cookieHeaders(result));
  } catch (error) {
    return json({ error: error.message || "Não foi possível criar a conta." }, 400);
  }
}
