const API_BASE = 'http://127.0.0.1:8000/api';

export function formatDateId(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatNumber(n?: number | null): string {
  return Number(n || 0).toLocaleString('id-ID');
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('umkm_token');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !endpoint.startsWith('/auth/login')) {
    localStorage.removeItem('umkm_token');
    localStorage.removeItem('umkm_user');
    window.location.href = '/login';
    throw new Error('Sesi berakhir, silakan login ulang.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    let message = data.message || 'Terjadi kesalahan pada server.';
    if (data.errors) {
      const firstErr = Object.values(data.errors as Record<string, string[]>).flat()[0];
      if (firstErr) message = firstErr;
    }
    throw new Error(message);
  }

  return data as T;
}
