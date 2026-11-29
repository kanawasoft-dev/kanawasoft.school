import { json, authenticatedSession, appendCookies, assertSameOrigin, readJson, TABLES, READ_ONLY_TABLES } from "../../_shared/supabase.js";

function safeQuery(searchParams) {
  const out = new URLSearchParams();
  for (const [key, value] of searchParams.entries()) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) || key.length > 64 || value.length > 500) continue;
    if (["apikey", "authorization", "columns"].includes(key.toLowerCase())) continue;
    out.append(key, value);
  }
  if (!out.has("select")) out.set("select", "*");
  return out;
}

export async function onRequest({ request, env, params }) {
  const table = String(params.table || "");
  if (!TABLES.has(table)) return json({ error: "Recurso não permitido." }, 404);
  const method = request.method.toUpperCase();
  if (!["GET", "POST"].includes(method)) return json({ error: "Método não permitido." }, 405);
  if (method === "POST" && READ_ONLY_TABLES.has(table)) return json({ error: "Este recurso é apenas de leitura." }, 405);
  try {
    if (method !== "GET") assertSameOrigin(request);
    const session = await authenticatedSession(request, env);
    if (!session.user) return appendCookies(json({ error: "Sessão expirada. Inicie sessão novamente." }, 401), session.cookies);
    const url = new URL(`${session.config.url}/rest/v1/${table}`);
    for (const [key, value] of safeQuery(new URL(request.url).searchParams)) url.searchParams.append(key, value);
    const headers = {
      apikey: session.config.key,
      Authorization: `Bearer ${session.accessToken}`,
      Accept: "application/json",
      "Accept-Profile": "public"
    };
    const init = { method, headers };
    if (method === "POST") {
      const body = await readJson(request);
      if (!body || typeof body !== "object") return json({ error: "Corpo inválido." }, 400);
      headers["Content-Profile"] = "public";
      headers.Prefer = "return=representation";
      init.body = JSON.stringify(body);
      headers["content-type"] = "application/json";
    }
    const upstream = await fetch(url, init);
    const raw = await upstream.text();
    const response = new Response(raw, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") || "application/json", "cache-control": "no-store" }
    });
    return appendCookies(response, session.cookies);
  } catch (error) {
    return json({ error: error.message || "Erro ao consultar dados." }, 400);
  }
}
