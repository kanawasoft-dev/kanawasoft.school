import { json, envConfig, cookieHeaders, appendCookies, assertSameOrigin, readJson } from "../../_shared/supabase.js";

export async function onRequestPost({ request, env }) {
  try {
    assertSameOrigin(request);
    const { email, password } = await readJson(request, 16 * 1024);
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return json({ error: "Informe o email e a palavra-passe." }, 400);
    }
    const config = envConfig(env);
    const upstream = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: config.key, "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password })
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return json({ error: "Não foi possível iniciar sessão. Verifique as credenciais ou a confirmação do email." }, 401);
    const response = json({ user: result.user, expires_at: result.expires_at || null });
    return appendCookies(response, cookieHeaders(result));
  } catch (error) {
    return json({ error: error.message || "Falha no início de sessão." }, 400);
  }
}
