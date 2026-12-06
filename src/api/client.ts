export const API_URL = String(import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(
  /\/$/,
  '',
);

const TIMEOUT_MS = 20000;

export type FieldProblem = { field: string; message: string };

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string = code,
    public details: FieldProblem[] = [],
    public retryAfter: number | null = null,
  ) {
    super(message);
  }
}

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: 'include',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
}

type ErrorBody = { error?: { code?: string; message?: string; details?: FieldProblem[] } };

async function toError(response: Response) {
  const retryAfter = Number(response.headers.get('Retry-After')) || null;
  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  const { code = 'generic', message, details } = body.error ?? {};
  return new ApiError(response.status, code, message, details, retryAfter);
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw await toError(response);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export async function get<T>(path: string): Promise<T> {
  return read<T>(await send(path, {}));
}

async function loadCsrfToken() {
  const { csrf_token } = await get<{ csrf_token: string }>('/admin/auth/csrf');
  csrfToken = csrf_token;
  return csrf_token;
}

type Options = { body?: object; key?: string; csv?: Blob };

async function change<T>(method: string, path: string, options: Options = {}): Promise<T> {
  const attempt = async () => {
    const headers: Record<string, string> = {
      'X-CSRF-Token': csrfToken ?? (await loadCsrfToken()),
    };
    let body: BodyInit | undefined;
    if (options.csv !== undefined) {
      headers['Content-Type'] = 'text/csv';
      body = options.csv;
    } else if (options.body) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }
    if (options.key) {
      headers['Idempotency-Key'] = options.key;
    }
    return read<T>(await send(path, { method, headers, body }));
  };
  try {
    return await attempt();
  } catch (error) {
    if (error instanceof ApiError && error.code === 'csrf_failed') {
      csrfToken = null;
      return attempt();
    }
    throw error;
  }
}

export const post = <T>(path: string, body?: object, key?: string) =>
  change<T>('POST', path, { body, key });

export const postCsv = <T>(path: string, csv: Blob) => change<T>('POST', path, { csv });

export const put = <T>(path: string, body?: object) => change<T>('PUT', path, { body });

export const patch = <T>(path: string, body: object) => change<T>('PATCH', path, { body });

export const remove = <T>(path: string) => change<T>('DELETE', path);

export function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function query(path: string, params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(name, String(value));
    }
  }
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}
