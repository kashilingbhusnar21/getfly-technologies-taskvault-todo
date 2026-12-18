const TOKEN_KEY = 'taskvault_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed with status ${response.status}`;
    const details = payload?.error?.details || [];
    const error = new Error(details.length ? `${message}: ${details.join(' ')}` : message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function registerUser(data) {
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  setToken(res.data.token);
  return res.data.user;
}

export async function loginUser(data) {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  setToken(res.data.token);
  return res.data.user;
}

export function logoutUser() {
  setToken(null);
}

export async function fetchProfile() {
  const res = await request('/api/auth/profile');
  return res.data;
}

export async function updateProfile(data) {
  const res = await request('/api/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function changePassword(data) {
  return request('/api/auth/password', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function fetchTasks({ status = '', priority = '', search = '' } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (search.trim()) params.set('search', search.trim());

  const query = params.toString();
  const res = await request(query ? `/api/tasks?${query}` : '/api/tasks');
  return res.data;
}

export async function fetchTaskStats() {
  const res = await request('/api/tasks/stats');
  return res.data;
}

export async function createTask(data) {
  const res = await request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateTask(id, data) {
  const res = await request(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function deleteTask(id) {
  return request(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
}
