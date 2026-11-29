import { json, authenticatedSession, appendCookies, assertSameOrigin, readJson, TABLES, READ_ONLY_TABLES } from "../../../_shared/supabase.js";

export async function onRequest({ request, env, params }) {
  const table = String(params.table || "");
  const id = String(params.id || "");
  if (!TABLES.has(table) || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Recurso não encontrado." }, 404);
  const method = request.method.toUpperCase();
  if (!["GET", "PATCH", "DELETE"].includes(method)) return json({ error: "Método não permitido." }, 405);
  if (method !== "GET" && READ_ONLY_TABLES.has(table)) return json({ error: "Este recurso é apenas de leitura." }, 405);
  try {
    if (method !== "GET") assertSameOrigin(request);
    const session = await authenticatedSession(request, env);
    if (!session.user) return appendCookies(json({ error: "Sessão expirada. Inicie sessão novamente." }, 401), session.cookies);
    const url = new URL(`${session.config.url}/rest/v1/${table}`);
    url.searchParams.set("id", `eq.${id}`);
    url.searchParams.set("select", "*");
    const headers = {
      apikey: session.config.key,
      Authorization: `Bearer ${session.accessToken}`,
      Accept: "application/json",
      "Accept-Profile": "public"
    };
    const init = { method, headers };
    if (method === "PATCH") {
      const body = await readJson(request);
      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Corpo inválido." }, 400);
      headers["Content-Profile"] = "public";
      headers.Prefer = "return=representation";
      headers["content-type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const upstream = await fetch(url, init);
    const raw = await upstream.text();
    const response = new Response(raw, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") || "application/json", "cache-control": "no-store" }
    });
    return appendCookies(response, session.cookies);
  } catch (error) {
    return json({ error: error.message || "Erro ao alterar dados." }, 400);
  }
}
