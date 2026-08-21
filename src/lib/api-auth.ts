/** Integration with the external counselor API (no new backend is created here). */

export const API_BASE = "http://127.0.0.1:5050";

const STORAGE_KEY = "sanad.api-session";

export type ApiSession = {
  email: string;
  username: string;
  fullName: string;
  token?: string;
};

const listeners = new Set<(s: ApiSession | null) => void>();

export function getApiSession(): ApiSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ApiSession) : null;
  } catch {
    return null;
  }
}

export function setApiSession(session: ApiSession | null) {
  if (typeof window !== "undefined") {
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(STORAGE_KEY);
  }
  listeners.forEach((fn) => fn(session));
}

export function onApiSessionChange(fn: (s: ApiSession | null) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function networkMessage() {
  return "تعذّر الاتصال بالخادم. تأكدي من تشغيل الخدمة على المنفذ 5050 ثم أعيدي المحاولة.";
}

async function post(path: string, body: unknown): Promise<{ ok: boolean; message?: string; data?: unknown }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: networkMessage() };
  }

  const text = await res.text();
  let data: unknown = undefined;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const fromServer =
      typeof data === "string"
        ? data
        : ((data as { message?: string; title?: string; error?: string } | undefined)?.message ??
          (data as { title?: string } | undefined)?.title ??
          (data as { error?: string } | undefined)?.error);
    return { ok: false, message: fromServer || `تعذّر تنفيذ الطلب (خطأ ${res.status})` };
  }

  return { ok: true, data };
}

export function createUser(input: {
  username: string;
  email: string;
  password: string;
  fullName: string;
}) {
  return post("/api/auth/create-user", {
    Username: input.username,
    Email: input.email,
    Password: input.password,
    FullName: input.fullName,
    Role: "Counselor",
  });
}

export function sendOtp(email: string) {
  return post("/api/auth/send-otp", email);
}

export function verifyOtp(email: string, code: string) {
  return post("/api/auth/verify-otp", { Email: email, Code: code });
}
