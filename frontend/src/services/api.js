import { supabase } from './supabase.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request(path, options = {}) {
  const {
    data: { session }
  } = await supabase.auth.getSession();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'Error al comunicarse con el servidor.');
  }

  return payload;
}

export const api = {
  // Usuario actual y gestión de cuentas (Admin)
  getMe: () => request('/users/me'),
  getUsers: () => request('/users'),
  getTechnicians: () => request('/users/technicians'),
  createUser: (data) =>
    request('/users', { method: 'POST', body: JSON.stringify(data) }),

  // Categorías
  getCategories: () => request('/categories'),
  createCategory: (name) =>
    request('/categories', { method: 'POST', body: JSON.stringify({ name }) }),

  // Tickets
  getTickets: (status) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/tickets${query}`);
  },
  createTicket: (data) =>
    request('/tickets', { method: 'POST', body: JSON.stringify(data) }),
  assignTechnician: (ticketId, technicianId) =>
    request(`/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ technician_id: technicianId })
    }),
  updateTicketStatus: (ticketId, status) =>
    request(`/tickets/${ticketId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  registerSolution: (ticketId, solution) =>
    request(`/tickets/${ticketId}/solution`, {
      method: 'PATCH',
      body: JSON.stringify({ solution })
    })
};
