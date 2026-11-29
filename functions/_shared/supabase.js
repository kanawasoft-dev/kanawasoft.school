const ACCESS_COOKIE = "__Host-ks_access";
const REFRESH_COOKIE = "__Host-ks_refresh";

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

export function envConfig(env) {
  const url = String(env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = String(env.SUPABASE_PUBLISHABLE_KEY || "");
  if (!url || !key) throw new Error("Supabase não está configurado no ambiente Cloudflare.");
  return { url, key };
}

function readCookies(request) {
  const raw = request.headers.get("Cookie") || "";
  return Object.fromEntries(raw.split(";").map(x => x.trim()).filter(Boolean).map(x => {
    const i = x.indexOf("="); return [x.slice(0, i), decodeURIComponent(x.slice(i + 1))];
  }));
}

export function cookieHeaders(tokens = {}) {
  const headers = [];
  const secure = "; Path=/; Secure; HttpOnly; SameSite=Lax";
  if (tokens.access_token) headers.push(`${ACCESS_COOKIE}=${encodeURIComponent(tokens.access_token)}${secure}; Max-Age=${Math.max(60, Number(tokens.expires_in || 3600))}`);
  if (tokens.refresh_token) headers.push(`${REFRESH_COOKIE}=${encodeURIComponent(tokens.refresh_token)}${secure}; Max-Age=2592000`);
  if (tokens.clear) {
    headers.push(`${ACCESS_COOKIE}=${secure}; Max-Age=0`);
    headers.push(`${REFRESH_COOKIE}=${secure}; Max-Age=0`);
  }
  return headers;
}

export function appendCookies(response, cookies = []) {
  for (const value of cookies) response.headers.append("Set-Cookie", value);
  return response;
}

export function assertSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  const expected = new URL(request.url).origin;
  if (origin !== expected) throw new Error("Origem não autorizada.");
  return true;
}

async function refreshSession(config, refreshToken) {
  if (!refreshToken) return null;
  const response = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: config.key, "content-type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken })
  });
  if (!response.ok) return null;
  return response.json();
}

export async function authenticatedSession(request, env) {
  const config = envConfig(env);
  const cookies = readCookies(request);
  let accessToken = cookies[ACCESS_COOKIE];
  let refreshToken = cookies[REFRESH_COOKIE];
  let rotated = null;

  const verify = async token => fetch(`${config.url}/auth/v1/user`, {
    headers: { apikey: config.key, Authorization: `Bearer ${token}` }
  });

  let response = accessToken ? await verify(accessToken) : null;
  if (!response || response.status === 401 || response.status === 403) {
    rotated = await refreshSession(config, refreshToken);
    if (!rotated?.access_token) return { config, user: null, accessToken: null, cookies: cookieHeaders({ clear: true }) };
    accessToken = rotated.access_token;
    refreshToken = rotated.refresh_token || refreshToken;
    response = await verify(accessToken);
  }
  if (!response?.ok) return { config, user: null, accessToken: null, cookies: cookieHeaders({ clear: true }) };
  const user = await response.json();
  return {
    config, user, accessToken,
    cookies: rotated ? cookieHeaders(rotated) : []
  };
}

export async function readJson(request, maxBytes = 1024 * 1024) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > maxBytes) throw new Error("Pedido demasiado grande.");
  const type = request.headers.get("content-type") || "";
  if (!type.includes("application/json")) throw new Error("Envie conteúdo JSON.");
  return request.json();
}

export const TABLES = new Set([
  "tenants", "tenant_campuses", "tenant_members", "academic_years", "audit_logs",
  "students", "guardians", "student_guardians", "staff", "programs", "classes",
  "subjects", "enrollments", "attendance", "assessments", "grades", "fee_accounts",
  "payments", "teaching_resources", "timetable_entries", "lesson_summaries",
  "student_incidents", "staff_employment", "payroll_runs", "payroll_items",
  "staff_leave_requests", "school_financial_documents", "school_financial_document_items",
  "school_financial_counters", "school_expenses", "school_accounts",
  "school_journal_counters", "school_journal_entries", "school_journal_lines",
  "school_scholarships", "school_stock_products", "school_stock_locations",
  "school_stock_balances", "school_stock_movements", "school_transport_vehicles",
  "school_transport_routes", "school_transport_stops", "school_transport_route_stops",
  "school_transport_assignments", "school_portal_links", "school_store_suppliers",
  "school_store_purchases", "school_store_purchase_items", "school_store_sales",
  "school_store_sale_items", "school_store_cash_sessions", "school_store_cash_movements",
  "school_store_sale_payments", "school_store_returns", "school_store_return_items"
]);

export const READ_ONLY_TABLES = new Set(["tenants", "tenant_members", "audit_logs"]);
