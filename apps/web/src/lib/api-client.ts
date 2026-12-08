'use client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export interface ApiMeta {
  requestId: string;
  timestamp: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    requestId?: string;
    timestamp?: string;
    details?: Array<{ field?: string; message: string }>;
  };
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null, roles?: string[]) {
  inMemoryAccessToken = token;
  if (typeof document !== 'undefined') {
    if (token) {
      document.cookie = 'ti_auth=1; Path=/; SameSite=Lax; Max-Age=604800';
      if (roles) {
        const isAdmin = roles.some((r) =>
          ['SUPER_ADMIN', 'ADMIN', 'COMPLIANCE', 'SUPPORT'].includes(r),
        );
        document.cookie = `ti_admin=${isAdmin ? '1' : '0'}; Path=/; SameSite=Lax; Max-Age=604800`;
      }
    } else {
      document.cookie = 'ti_auth=; Path=/; Max-Age=0';
      document.cookie = 'ti_admin=; Path=/; Max-Age=0';
    }
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        setAccessToken(null);
        return null;
      }
      const json = (await res.json()) as ApiSuccessEnvelope<{ accessToken: string }>;
      if (json.success && json.data?.accessToken) {
        setAccessToken(json.data.accessToken);
        return json.data.accessToken;
      }
      setAccessToken(null);
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; isFormData?: boolean } = {},
): Promise<{ data: T; meta: ApiMeta }> {
  const { skipAuth, isFormData, headers: customHeaders, ...rest } = options;

  const makeCall = async (token: string | null) => {
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(customHeaders as Record<string, string> | undefined),
    };
    if (token && !skipAuth) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(`${API_BASE}${path}`, {
      ...rest,
      credentials: 'include',
      headers,
    });
  };

  let res = await makeCall(inMemoryAccessToken);

  if (res.status === 401 && !skipAuth && path !== '/auth/refresh' && path !== '/auth/login') {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await makeCall(refreshed);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) {
      throw new ApiClientError(res.status, 'INTERNAL_ERROR', `Request failed (${res.status})`);
    }
    return {
      data: (await res.text()) as unknown as T,
      meta: { requestId: '', timestamp: new Date().toISOString() },
    };
  }

  const json = (await res.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
  if (!res.ok || !json.success) {
    const err = !json.success ? json.error : undefined;
    throw new ApiClientError(
      res.status,
      err?.code || 'API_ERROR',
      err?.message || `Request failed with status ${res.status}`,
      err?.details,
    );
  }

  return { data: json.data, meta: json.meta };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; isFormData?: boolean } = {},
): Promise<T> {
  const res = await apiRequestWithMeta<T>(path, options);
  return res.data;
}

export async function apiDownloadBlob(path: string): Promise<Blob> {
  const makeCall = (token: string | null) =>
    fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

  let res = await makeCall(inMemoryAccessToken);
  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) res = await makeCall(refreshed);
  }
  if (!res.ok) {
    throw new ApiClientError(res.status, 'DOWNLOAD_FAILED', 'Failed to export file');
  }
  return res.blob();
}

