const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function extractYoutubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const value = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;
  try {
    const normalized = value.startsWith('http') ? value : `https://${value}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.includes('youtube')) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => ['embed', 'shorts', 'live', 'v'].includes(p));
      if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    // ignore
  }
  const match = value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

export const api = {
  health: () => request('/api/health'),

  getMovies: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    return request(`/api/movies${qs ? `?${qs}` : ''}`);
  },

  getMovie: (id) => request(`/api/movies/${encodeURIComponent(id)}`),

  createMovie: (payload) =>
    request('/api/movies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMovie: (id, payload) =>
    request(`/api/movies/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteMovie: (id) =>
    request(`/api/movies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  seedCatalog: () =>
    request('/api/movies/seed', {
      method: 'POST',
    }),

  resolveYoutube: (url) =>
    request(`/api/youtube/resolve?url=${encodeURIComponent(url)}`),

  getMyList: (userId) => request(`/api/user/${encodeURIComponent(userId)}/mylist`),

  addToMyList: (userId, movieId) =>
    request(`/api/user/${encodeURIComponent(userId)}/mylist`, {
      method: 'POST',
      body: JSON.stringify({ movieId }),
    }),

  removeFromMyList: (userId, movieId) =>
    request(`/api/user/${encodeURIComponent(userId)}/mylist/${encodeURIComponent(movieId)}`, {
      method: 'DELETE',
    }),

  getProgress: (userId) => request(`/api/user/${encodeURIComponent(userId)}/progress`),

  saveProgress: (userId, payload) =>
    request(`/api/user/${encodeURIComponent(userId)}/progress`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
