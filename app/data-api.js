(() => {
  const request = async (path, options = {}) => {
    const response = await fetch(path, {
      credentials: "same-origin",
      cache: "no-store",
      ...options,
      headers: { ...(options.body ? { "content-type": "application/json" } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Pedido falhou (${response.status}).`);
    return data;
  };
  const queryString = query => {
    const params = new URLSearchParams();
    Object.entries(query || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) params.set(key, String(value));
    });
    const value = params.toString();
    return value ? `?${value}` : "";
  };
  window.KanawaAPI = Object.freeze({
    health: () => request("/api/health"),
    login: (email, password) => request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
    register: (email, password, school) => request("/api/auth/register", { method: "POST", body: JSON.stringify({ email, password, school }) }),
    registerSchool: () => request("/api/auth/register-school", { method: "POST", body: "{}" }),
    session: () => request("/api/auth/session"),
    logout: () => request("/api/auth/logout", { method: "POST", body: "{}" }),
    list: (table, query = {}) => request(`/api/data/${encodeURIComponent(table)}${queryString(query)}`),
    insert: (table, row) => request(`/api/data/${encodeURIComponent(table)}`, { method: "POST", body: JSON.stringify(row) }),
    update: (table, id, changes) => request(`/api/data/${encodeURIComponent(table)}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(changes) }),
    remove: (table, id) => request(`/api/data/${encodeURIComponent(table)}/${encodeURIComponent(id)}`, { method: "DELETE" })
  });
})();
