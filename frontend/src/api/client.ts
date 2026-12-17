import { ApiError } from '@/lib/errors';

const TOKEN_KEY = 'caa_portal_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  error?: {
    code?: string;
    details?: unknown;
  };
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<ApiEnvelope<T>>;

  if (!response.ok) {
    throw new ApiError(
      payload.message || `Request failed (${response.status})`,
      response.status,
      payload.error?.code
    );
  }

  return payload.data as T;
}

export async function downloadInvoiceReceipt(invoiceId: string, filename: string): Promise<void> {
  const token = getAuthToken();
  const response = await fetch(`/api/invoices/${invoiceId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new ApiError(`Could not download invoice (${response.status})`, response.status);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
