import { auth } from './auth';

const BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  errors: string[];

  constructor(status: number, message: string, errors: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

type Options = Omit<RequestInit, 'body'> & { body?: unknown; ifMatch?: number };

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers = new Headers(opts.headers);
  if (opts.body !== undefined) headers.set('Content-Type', 'application/json');
  const isAdmin = path.startsWith('/api/admin');
  const token = auth.getToken();
  if (isAdmin && token) headers.set('Authorization', `Bearer ${token}`);
  if (opts.ifMatch !== undefined) headers.set('If-Match', `"${opts.ifMatch}"`);

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...opts,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!res.ok) {
    if (res.status === 401 && isAdmin && !path.includes('/auth/login')) auth.clear();
    const body = (data ?? {}) as { detail?: string; title?: string; errors?: string[] };
    const message = body.detail ?? body.title ?? `Request failed (${res.status}).`;
    throw new ApiError(res.status, message, Array.isArray(body.errors) ? body.errors : []);
  }
  return data as T;
}

/** Upload a file straight to Cloudinary using the signature issued by the API. Audio uses the video endpoint. */
export async function uploadToCloudinary(
  sig: { cloudName: string | null; apiKey: string | null; folder: string | null; uploadPreset: string | null; timestamp: number; signature: string | null },
  file: File,
  resource: 'image' | 'video' = 'image',
): Promise<{ public_id: string; secure_url: string; width: number; height: number; bytes: number; format: string }> {
  if (!sig.cloudName || !sig.apiKey || !sig.signature) {
    throw new ApiError(0, 'Cloudinary is not configured on the server.');
  }
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('signature', sig.signature);
  if (sig.folder) form.append('folder', sig.folder);
  if (sig.uploadPreset) form.append('upload_preset', sig.uploadPreset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${resource}/upload`, { method: 'POST', body: form });
  const data = (await res.json()) as { error?: { message?: string } } & Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(res.status, data.error?.message ?? 'Upload to Cloudinary failed.');
  }
  return data as unknown as { public_id: string; secure_url: string; width: number; height: number; bytes: number; format: string };
}
