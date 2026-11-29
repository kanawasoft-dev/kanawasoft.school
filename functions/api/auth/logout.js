import { json, cookieHeaders, appendCookies, assertSameOrigin } from "../../_shared/supabase.js";

export async function onRequestPost({ request }) {
  try { assertSameOrigin(request); } catch (error) { return json({ error: error.message }, 403); }
  return appendCookies(json({ success: true }), cookieHeaders({ clear: true }));
}
