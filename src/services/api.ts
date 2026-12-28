const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api/v1';

const ACCESS_KEY = 'eventhub_access_token';
const REFRESH_KEY = 'eventhub_refresh_token';

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh?: string) {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function parseErrorMessage(res: Response): Promise<ApiError> {
  let payload: Record<string, unknown> = {};
  try {
    payload = await res.json();
  } catch {
    return new ApiError(`Request failed (${res.status})`, res.status);
  }
  const errObj = payload.error as Record<string, unknown> | undefined;
  const details = errObj?.details || payload;
  let message =
    (errObj?.message as string) ||
    (payload.detail as string) ||
    `Request failed (${res.status})`;

  if (details && typeof details === 'object' && !Array.isArray(details)) {
    const firstKey = Object.keys(details)[0];
    if (firstKey && firstKey !== 'detail') {
      const val = (details as Record<string, unknown>)[firstKey];
      if (Array.isArray(val) && val.length > 0) {
        message = `${firstKey}: ${String(val[0])}`;
      }
    }
  }
  return new ApiError(message, res.status, details);
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/accounts/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      clearTokens();
      return null;
    }
    const data = await res.json();
    if (data.access) {
      setTokens(data.access, data.refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach Community EventHub server. Ensure the backend is running on port 8000.',
      0
    );
  }

  if (res.status === 401 && retryOnAuth && getRefreshToken()) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    throw await parseErrorMessage(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export function resolveEventBanner(bannerImage: string | null, bannerUrl: string): string {
  if (bannerImage) {
    if (bannerImage.startsWith('http')) return bannerImage;
    const baseRoot = API_BASE_URL.replace(/\/api\/v1$/, '');
    return `${baseRoot}${bannerImage}`;
  }
  return bannerUrl || '/images/hero-workshop.jpg';
}

export function formatEventTimeRange(startTime: string, endTime: string): string {
  const fmt = (t: string) => {
    const [hStr, mStr] = t.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  };
  return `${fmt(startTime)} – ${fmt(endTime)}`;
}

export function formatEventDateLabel(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
  });
}
