import client, { unwrap } from "./client.js";

/* ---------------- Admin auth — /api/admin ---------------- */

// GET /api/admin/exists  (public)
export async function checkAdminExists() {
  const res = await client.get("/admin/exists");
  return unwrap(res)?.exists ?? false;
}

// POST /api/admin/register  (public)
export async function registerAdmin({ name, email, password, confirmPassword }) {
  const res = await client.post("/admin/register", { name, email, password, confirmPassword });
  return unwrap(res);
}

// POST /api/admin/login  (public)
export async function loginAdmin({ email, password }) {
  const res = await client.post("/admin/login", { email, password });
  return unwrap(res); // { token, admin }
}

// GET /api/admin/me  (admin)
export async function fetchAdminProfile() {
  const res = await client.get("/admin/me");
  return unwrap(res);
}

/* ---------------- User management — /api/admin/users ---------------- */

// POST /api/admin/users  (admin)
export async function createEmployee({ name, email, password, department }) {
  const res = await client.post("/admin/users", { name, email, password, department });
  const data = unwrap(res);
  // Backend may return the employee directly, or wrapped as { user: {...} }
  // / { employee: {...} } — same ambiguity listEmployees() already guards against.
  if (data?.id || data?._id) return data;
  return data?.user ?? data?.employee ?? data;
}

// GET /api/admin/users  (admin)
export async function listEmployees() {
  const res = await client.get("/admin/users");
  const data = unwrap(res);
  return Array.isArray(data) ? data : data?.users ?? [];
}

// GET /api/admin/users/:id  (admin)
export async function fetchEmployee(id) {
  const res = await client.get(`/admin/users/${id}`);
  return unwrap(res);
}

// PUT /api/admin/users/:id  (admin) — only send fields that changed
export async function updateEmployee(id, patch) {
  const res = await client.put(`/admin/users/${id}`, patch);
  return unwrap(res);
}

// DELETE /api/admin/users/:id  (admin)
export async function deleteEmployee(id) {
  const res = await client.delete(`/admin/users/${id}`);
  return unwrap(res);
}

// POST /api/admin/users/:id/resend-credentials  (admin)
export async function resendCredentials(id, newPassword) {
  const res = await client.post(`/admin/users/${id}/resend-credentials`, { newPassword });
  return unwrap(res);
}

/* ---------------- Attendance oversight — /api/admin/attendance ---------------- */

// GET /api/admin/attendance  (admin)
export async function listAllAttendance() {
  const res = await client.get("/admin/attendance");
  const data = unwrap(res);
  return Array.isArray(data) ? data : data?.records ?? [];
}

// GET /api/admin/attendance/:userId/history?from=&to=  (admin)
export async function fetchEmployeeHistory(userId, { from, to } = {}) {
  const res = await client.get(`/admin/attendance/${userId}/history`, {
    params: { from, to },
  });
  const data = unwrap(res);
  return Array.isArray(data) ? data : data?.history ?? [];
}

// GET /api/admin/attendance/session/:id  (admin)
export async function fetchAttendanceSession(id) {
  const res = await client.get(`/admin/attendance/session/${id}`);
  return unwrap(res);
}
