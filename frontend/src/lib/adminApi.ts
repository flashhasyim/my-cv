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

/** Alamat pratinjau untuk key tersimpan; key S3 dialihkan backend ke CloudFront. */
export const previewUrl = (key: string) => (key.startsWith("/") ? key : `/api/${key}`);

/** Upload file ke S3 (presigned URL) atau ke backend, mengembalikan key-nya. */
export async function uploadFile(file: File): Promise<string> {
  const { uploadUrl, key, maxBytes } = await api<{ uploadUrl: string; key: string; maxBytes?: number }>(
    "/admin/uploads/presign",
    { method: "POST", body: JSON.stringify({ filename: file.name, contentType: file.type }) },
  );
  if (maxBytes && file.size > maxBytes) {
    throw new Error(`Ukuran maksimal ${Math.floor(maxBytes / 1024 / 1024)} MB`);
  }
  // Token hanya dikirim ke backend sendiri, tidak pernah ke S3.
  const local = uploadUrl.startsWith("/");
  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type,
      ...(local ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: file,
  });
  if (!put.ok) throw new Error(`Upload gagal (${put.status})`);
  return key;
}
