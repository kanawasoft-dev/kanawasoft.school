import { json, authenticatedSession, appendCookies } from "../../_shared/supabase.js";

export async function onRequestGet({ request, env }) {
  try {
    const session = await authenticatedSession(request, env);
    if (!session.user) return appendCookies(json({ authenticated: false }, 401), session.cookies);
    return appendCookies(json({ authenticated: true, user: session.user }), session.cookies);
  } catch (error) {
    return json({ error: "Serviço de autenticação indisponível." }, 503);
  }
}
