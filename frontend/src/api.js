const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'park_auth_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    ...options
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload.data;
}

export function checkHealth() {
  return request('/api/health');
}

export function registerUser(userData) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
}

export function loginUser(credentials) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  });
}

export function getCurrentUser() {
  return request('/api/auth/me');
}

export function getSlots(statusFilter = '') {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
  return request(`/api/slots${query}`);
}

export function getSlotById(id) {
  return request(`/api/slots/${id}`);
}

export function createSlot(slotData) {
  return request('/api/slots', {
    method: 'POST',
    body: JSON.stringify(slotData)
  });
}

export function updateSlot(id, slotData) {
  return request(`/api/slots/${id}`, {
    method: 'PUT',
    body: JSON.stringify(slotData)
  });
}

export function deleteSlot(id) {
  return request(`/api/slots/${id}`, {
    method: 'DELETE'
  });
}

export function getBookings(statusFilter = '') {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
  return request(`/api/bookings${query}`);
}

export function getBookingById(id) {
  return request(`/api/bookings/${id}`);
}

export function createBooking(bookingData) {
  return request('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData)
  });
}

export function updateBooking(id, bookingData) {
  return request(`/api/bookings/${id}`, {
    method: 'PUT',
    body: JSON.stringify(bookingData)
  });
}

export function cancelBooking(id) {
  return request(`/api/bookings/${id}`, {
    method: 'DELETE'
  });
}
