const TOKEN_KEY = "cv_admin_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const msg = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new ApiError(res.status, msg ?? `Request gagal (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

/** Upload file langsung ke S3 lewat presigned URL, mengembalikan key objek. */
export async function uploadFile(file: File): Promise<string> {
  const { uploadUrl, key } = await api<{ uploadUrl: string; key: string }>(
    "/admin/uploads/presign",
    { method: "POST", body: JSON.stringify({ filename: file.name, contentType: file.type }) },
  );
  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!put.ok) throw new Error(`Upload ke S3 gagal (${put.status})`);
  return key;
}
