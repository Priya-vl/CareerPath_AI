const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
// NOTE: tokens live in localStorage for simplicity; an httpOnly-cookie flow is safer (see README).
export const auth = {
  get: () => localStorage.getItem("access"),
  set: (a: string, r: string, role: string) => { localStorage.setItem("access", a); localStorage.setItem("refresh", r); localStorage.setItem("role", role); },
  clear: () => ["access", "refresh", "role"].forEach((k) => localStorage.removeItem(k)),
  role: () => localStorage.getItem("role") || "student",
};
/** Counts requests that have been pending for over 4 seconds (used to show the 'waking up the server' notice). */
export const apiStatus = { slow: 0, listeners: new Set<() => void>(), emit() { this.listeners.forEach((f) => f()); } };
export async function api(path: string, method = "GET", body?: unknown) {
  let slow = false; const timer = setTimeout(() => { slow = true; apiStatus.slow++; apiStatus.emit(); }, 4000);
  let res: any;
  try {
    res = await fetch(BASE + path, {
    method, headers: { "Content-Type": "application/json", ...(auth.get() ? { Authorization: `Bearer ${auth.get()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    });
  } finally { clearTimeout(timer); if (slow) { apiStatus.slow--; apiStatus.emit(); } }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && auth.get()) { auth.clear(); location.href = "/login"; }
  if (!res.ok) {
    const flat = Object.entries(data).map(([k, v]) => `${k}: ${([] as any[]).concat(v as any).join(" ")}`).join(" · ");
    throw new Error((data as any).detail || flat || "Request failed");
  }
  return data;
}
export const home = (_r: string) => "/";
