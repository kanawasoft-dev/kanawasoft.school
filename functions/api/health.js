import { json } from "../_shared/supabase.js";

export async function onRequestGet({ env }) {
  const configured = Boolean(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
  return json({
    service: "kanawasoft-school-api",
    status: configured ? "ready" : "configuration_required",
    supabase: configured ? "configured" : "missing_environment_variables",
    timestamp: new Date().toISOString()
  }, configured ? 200 : 503);
}
