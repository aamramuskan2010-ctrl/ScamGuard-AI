import type {
  AnalysisReport,
  AssistantReply,
  EducationPayload,
  Language,
  Paginated,
  PublicConfig,
  PublicUser,
  RiskLevel,
  ScanKind,
  ScanListItem,
  StatsResponse,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let unauthorizedHandler: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the ScamGuard server. Check that the API is running.');
  }

  if (res.status === 204) return undefined as T;
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new ApiError(res.status, 'HTTP_ERROR', `Request failed with status ${res.status}.`);
    return (await res.text()) as unknown as T;
  }
  const body = (await res.json()) as unknown;
  if (!res.ok) {
    const err = body as { error?: { code?: string; message?: string; details?: unknown } };
    if (res.status === 401) unauthorizedHandler?.();
    throw new ApiError(
      res.status,
      err.error?.code ?? 'ERROR',
      err.error?.message ?? `Request failed with status ${res.status}.`,
      err.error?.details,
    );
  }
  return body as T;
}

// ---- Auth -------------------------------------------------------------------

export interface AuthResponse {
  user: PublicUser;
  token: string;
  expiresAt: string;
}

export const authApi = {
  register: (input: { email: string; password: string; name: string; locale?: Language }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  google: (input: { credential: string; locale?: Language }) =>
    request<AuthResponse>('/api/auth/google', { method: 'POST', body: JSON.stringify(input) }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ user: PublicUser }>('/api/auth/me'),
  update: (input: { name?: string; locale?: Language; storeContent?: boolean }) =>
    request<{ user: PublicUser }>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(input) }),
  deleteAccount: () => request<{ ok: boolean; message: string }>('/api/auth/me', { method: 'DELETE' }),
};

// ---- Config -----------------------------------------------------------------

export const metaApi = {
  config: () => request<{ config: PublicConfig }>('/api/meta/config'),
  health: () => request<{ status: string; time: string }>('/api/health'),
};

// ---- Scans ------------------------------------------------------------------

export interface ScanPayload {
  text: string;
  language?: Language;
  enableAi?: boolean;
  channel?: string;
  offerType?: string;
  emailRaw?: string;
}

export const scanApi = {
  message: (payload: ScanPayload) =>
    request<{ report: AnalysisReport }>('/api/scans/message', { method: 'POST', body: JSON.stringify(payload) }),
  url: (payload: ScanPayload) =>
    request<{ report: AnalysisReport }>('/api/scans/url', { method: 'POST', body: JSON.stringify(payload) }),
  offer: (payload: ScanPayload) =>
    request<{ report: AnalysisReport }>('/api/scans/offer', { method: 'POST', body: JSON.stringify(payload) }),
  email: (payload: ScanPayload) =>
    request<{ report: AnalysisReport }>('/api/scans/email', { method: 'POST', body: JSON.stringify(payload) }),
  emailFile: (file: File, language?: Language) => {
    const form = new FormData();
    form.append('file', file);
    if (language) form.append('language', language);
    return request<{ report: AnalysisReport }>('/api/scans/email', { method: 'POST', body: form });
  },
  screenshot: (file: File, language?: Language) => {
    const form = new FormData();
    form.append('image', file);
    if (language) form.append('language', language);
    return request<{ report: AnalysisReport }>('/api/scans/screenshot', { method: 'POST', body: form });
  },
};

// ---- History ----------------------------------------------------------------

export interface HistoryQuery {
  q?: string;
  kind?: ScanKind;
  risk?: RiskLevel;
  page?: number;
  pageSize?: number;
}

export const historyApi = {
  list: (query: HistoryQuery = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params.set(key, String(value));
    });
    const qs = params.toString();
    return request<Paginated<ScanListItem>>(`/api/history${qs ? `?${qs}` : ''}`);
  },
  stats: () => request<{ stats: StatsResponse }>('/api/history/stats'),
  get: (id: string) => request<{ report: AnalysisReport }>(`/api/history/${encodeURIComponent(id)}`),
  remove: (id: string) => request<{ ok: boolean }>(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clear: () => request<{ ok: boolean; removed: number }>('/api/history', { method: 'DELETE' }),
  exportUrl: (id: string, format: 'pdf' | 'json') =>
    `${API_BASE}/api/history/${encodeURIComponent(id)}/export/${format}`,
};

// ---- Assistant --------------------------------------------------------------

export const assistantApi = {
  send: (messages: { role: 'user' | 'assistant'; content: string }[], locale: Language) =>
    request<AssistantReply>('/api/assistant', { method: 'POST', body: JSON.stringify({ messages, locale }) }),
};

// ---- Education --------------------------------------------------------------

export const educationApi = {
  all: () => request<EducationPayload>('/api/education'),
  article: (id: string) => request<{ article: import('./types').Article }>(`/api/education/articles/${encodeURIComponent(id)}`),
};
