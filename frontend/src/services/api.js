// API Service communicating with the FastAPI backend

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const getAuthHeaders = (includeJsonContentType = true) => {
  const token = localStorage.getItem('token');
  return {
    ...(includeJsonContentType ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const parseErrorMessage = async (response) => {
  try {
    const data = await response.json();
    if (data.detail) {
      if (Array.isArray(data.detail)) {
        return data.detail
          .map((err) => `${err.loc?.slice(-1)[0] || 'field'}: ${err.msg}`)
          .join(', ');
      }
      return String(data.detail);
    }
    if (data.message) return data.message;
    return `Error: ${response.status} ${response.statusText}`;
  } catch {
    return `Server error (${response.status})`;
  }
};

const requestJson = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    const errorMsg = await parseErrorMessage(res);
    const error = new Error(errorMsg);
    error.status = res.status;
    throw error;
  }
  if (res.status === 204) return null;
  return await res.json();
};

export const authAPI = {
  async register({ username, email, password, role = 'USER' }) {
    return requestJson('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, role }),
    });
  },

  async login({ username_or_email, password }) {
    return requestJson('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username_or_email, password }),
    });
  },

  async getProfile() {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token');
        return null;
      }
      const errorMsg = await parseErrorMessage(res);
      throw new Error(errorMsg);
    }

    return await res.json();
  },

  async getHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`, { method: 'GET' });
      if (!res.ok) return { status: 'down', code: res.status };
      const data = await res.json();
      return { status: data.status === 'healthy' ? 'online' : 'degraded', raw: data };
    } catch (e) {
      return { status: 'offline', error: e.message };
    }
  },

  async getHome() {
    try {
      const res = await fetch(`${API_BASE}/`, { method: 'GET' });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};

export const usersAPI = {
  async getProfile() {
    return requestJson('/api/v1/users/profile', {
      method: 'GET',
      headers: getAuthHeaders(),
    });
  },

  async updateProfile({ full_name, avatar_url }) {
    return requestJson('/api/v1/users/profile', {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        full_name: full_name === '' ? null : full_name,
        avatar_url: avatar_url === '' ? null : avatar_url,
      }),
    });
  },
};

export const creatorsAPI = {
  async getProfile() {
    const res = await fetch(`${API_BASE}/api/v1/creators/profile`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      const errorMsg = await parseErrorMessage(res);
      const error = new Error(errorMsg);
      error.status = res.status;
      throw error;
    }
    return await res.json();
  },

  async createProfile({ artist_name, bio, website }) {
    return requestJson('/api/v1/creators/profile', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        artist_name,
        bio: bio === '' ? null : bio,
        website: website === '' ? null : website,
      }),
    });
  },

  async updateProfile({ artist_name, bio, website }) {
    return requestJson('/api/v1/creators/profile', {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        artist_name: artist_name === '' ? null : artist_name,
        bio: bio === '' ? null : bio,
        website: website === '' ? null : website,
      }),
    });
  },
};

export const albumsAPI = {
  async getAll(skip = 0, limit = 100) {
    return requestJson(`/api/v1/albums?skip=${skip}&limit=${limit}`, {
      method: 'GET',
    });
  },

  async getMyAlbums() {
    return requestJson('/api/v1/albums/my-albums', {
      method: 'GET',
      headers: getAuthHeaders(),
    });
  },

  async getById(albumId) {
    return requestJson(`/api/v1/albums/${albumId}`, {
      method: 'GET',
    });
  },

  async create({ name, artist, description, cover_image_url, release_date }) {
    return requestJson('/api/v1/albums', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        name,
        artist,
        description: description?.trim() ? description.trim() : null,
        cover_image_url: cover_image_url?.trim() ? cover_image_url.trim() : null,
        release_date: release_date?.trim() ? release_date.trim() : null,
      }),
    });
  },

  async update(albumId, { name, artist, description, cover_image_url, release_date }) {
    const payload = {};
    if (name !== undefined) payload.name = name;
    if (artist !== undefined) payload.artist = artist;
    if (description !== undefined) payload.description = description?.trim() ? description.trim() : null;
    if (cover_image_url !== undefined) payload.cover_image_url = cover_image_url?.trim() ? cover_image_url.trim() : null;
    if (release_date !== undefined) payload.release_date = release_date?.trim() ? release_date.trim() : null;

    return requestJson(`/api/v1/albums/${albumId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
  },

  async delete(albumId) {
    return requestJson(`/api/v1/albums/${albumId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },
};

export const songsAPI = {
  async getAll(skip = 0, limit = 100) {
    return requestJson(`/api/v1/songs?skip=${skip}&limit=${limit}`, {
      method: 'GET',
    });
  },

  async getMySongs(skip = 0, limit = 100) {
    return requestJson(`/api/v1/songs/my-songs?skip=${skip}&limit=${limit}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
  },

  async getById(songId) {
    return requestJson(`/api/v1/songs/${songId}`, {
      method: 'GET',
    });
  },

  async create({ title, lyrics, genre, duration_seconds, album_id }) {
    return requestJson('/api/v1/songs', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        title,
        lyrics: lyrics?.trim() ? lyrics.trim() : null,
        genre,
        duration_seconds: Number(duration_seconds),
        album_id: album_id ? Number(album_id) : null,
      }),
    });
  },

  async update(songId, { title, lyrics, genre, duration_seconds, album_id }) {
    const payload = {};
    if (title !== undefined) payload.title = title;
    if (lyrics !== undefined) payload.lyrics = lyrics?.trim() ? lyrics.trim() : null;
    if (genre !== undefined) payload.genre = genre;
    if (duration_seconds !== undefined) payload.duration_seconds = Number(duration_seconds);
    if (album_id !== undefined) payload.album_id = album_id ? Number(album_id) : null;

    return requestJson(`/api/v1/songs/${songId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
  },

  async delete(songId) {
    return requestJson(`/api/v1/songs/${songId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
  },

  async uploadAudio(songId, file) {
    const formData = new FormData();
    formData.append('file', file);

    return requestJson(`/api/v1/songs/${songId}/audio`, {
      method: 'POST',
      headers: getAuthHeaders(false),
      body: formData,
    });
  },

  async getPlaybackUrl(songId) {
    return requestJson(`/api/v1/songs/${songId}/playback-url`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
  },
};
