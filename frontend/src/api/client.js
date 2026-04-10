const BASE_URL = '/api'

function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  localStorage.setItem('token', token)
}

export function clearToken() {
  localStorage.removeItem('token')
}

export async function api(endpoint, options = {}) {
  const token = getToken()
  const headers = { ...options.headers }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(options.body)
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(error.detail || 'API Error')
  }

  return res.json()
}

export const authAPI = {
  login: (username, password) =>
    api('/auth/login', { method: 'POST', body: { username, password } }),
  register: (username, password, display_name) =>
    api('/auth/register', { method: 'POST', body: { username, password, display_name } }),
}

export const channelAPI = {
  list: () => api('/channels'),
  create: (name, description, is_private = false) =>
    api('/channels', { method: 'POST', body: { name, description, is_private } }),
  join: (id) => api(`/channels/${id}/join`, { method: 'POST' }),
  leave: (id) => api(`/channels/${id}/leave`, { method: 'POST' }),
  invite: (id, user_ids) => api(`/channels/${id}/invite`, { method: 'POST', body: { user_ids } }),
  members: (id) => api(`/channels/${id}/members`),
  messages: (id, before) =>
    api(`/channels/${id}/messages${before ? `?before=${before}&limit=50` : '?limit=50'}`),
}

export const dmAPI = {
  conversations: () => api('/dm/conversations'),
  messages: (userId, before) =>
    api(`/dm/${userId}/messages${before ? `?before=${before}&limit=50` : '?limit=50'}`),
}

export const userAPI = {
  list: () => api('/users'),
}

export const fileAPI = {
  upload: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api('/files/upload', { method: 'POST', body: form })
  },
}
