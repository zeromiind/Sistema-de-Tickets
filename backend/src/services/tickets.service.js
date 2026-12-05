import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';

const TICKET_SELECT = `
  id,
  title,
  description,
  status,
  solution,
  created_at,
  updated_at,
  closed_at,
  category_id,
  category:categories(id, name),
  created_by,
  creator:profiles!tickets_created_by_fkey(id, full_name, email),
  assigned_to,
  technician:profiles!tickets_assigned_to_fkey(id, full_name, email)
`;

const VALID_MANUAL_STATUSES = ['open', 'in_progress'];

/**
 * Obtiene un ticket por ID y valida que el técnico solo acceda a sus tickets asignados.
 */
async function getAuthorizedTicket(ticketId, user) {
  const { data: ticket, error } = await supabaseAdmin
    .from('tickets')
    .select('id, status, assigned_to')
    .eq('id', ticketId)
    .single();

  if (error || !ticket) {
    throw new AppError('Ticket no encontrado.', 404);
  }

  if (user.role === 'technician' && ticket.assigned_to !== user.id) {
    throw new AppError('Solo puedes gestionar tickets asignados a tu cuenta.', 403);
  }

  return ticket;
}

/**
 * Lista tickets aplicando visibilidad estricta según el rol del usuario.
 */
export async function listTickets(user, statusFilter) {
  let query = supabaseAdmin
    .from('tickets')
    .select(TICKET_SELECT)
    .order('created_at', { ascending: false });

  if (user.role === 'user') {
    query = query.eq('created_by', user.id);
  } else if (user.role === 'technician') {
    query = query.eq('assigned_to', user.id);
  }

  if (statusFilter) {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Crea un ticket heredando automáticamente la categoría del perfil del creador.
 */
export async function createTicket(user, { title, description }) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';

  if (!cleanTitle || !cleanDescription) {
    throw new AppError('El título y la descripción son obligatorios.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('tickets')
    .insert({
      title: cleanTitle,
      description: cleanDescription,
      category_id: user.category_id || null,
      created_by: user.id,
      status: 'open'
    })
    .select(TICKET_SELECT)
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Asigna un técnico a un ticket (operación exclusiva del administrador).
 */
export async function assignTechnician(ticketId, technicianId) {
  if (!technicianId) {
    throw new AppError('Debes seleccionar un técnico.', 400);
  }

  const { data: ticket, error: ticketError } = await supabaseAdmin
    .from('tickets')
    .select('id, status')
    .eq('id', ticketId)
    .single();

  if (ticketError || !ticket) {
    throw new AppError('Ticket no encontrado.', 404);
  }

  if (ticket.status === 'closed') {
    throw new AppError('No se puede reasignar un ticket cerrado.', 400);
  }

  const { data: tech, error: techError } = await supabaseAdmin
    .from('profiles')
    .select('id, role')
    .eq('id', technicianId)
    .single();

  if (techError || !tech || tech.role !== 'technician') {
    throw new AppError('El usuario seleccionado no es un técnico válido.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('tickets')
    .update({ assigned_to: technicianId })
    .eq('id', ticketId)
    .select(TICKET_SELECT)
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Cambia el estado manual de un ticket ('open' o 'in_progress').
 * El cierre ('closed') ocurre únicamente al registrar una solución.
 */
export async function updateTicketStatus(ticketId, user, status) {
  if (!VALID_MANUAL_STATUSES.includes(status)) {
    throw new AppError(
      'Estado inválido. Para cerrar un ticket debes registrar la solución.',
      400
    );
  }

  const ticket = await getAuthorizedTicket(ticketId, user);
  if (ticket.status === 'closed') {
    throw new AppError('Un ticket cerrado no puede cambiar de estado.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('tickets')
    .update({ status })
    .eq('id', ticketId)
    .select(TICKET_SELECT)
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}

/**
 * Registra la solución del problema y cierra el ticket automáticamente.
 */
export async function registerSolution(ticketId, user, solution) {
  const cleanSolution = typeof solution === 'string' ? solution.trim() : '';
  if (!cleanSolution) {
    throw new AppError('La descripción de la solución es obligatoria.', 400);
  }

  const ticket = await getAuthorizedTicket(ticketId, user);
  if (ticket.status === 'closed') {
    throw new AppError('Este ticket ya se encuentra cerrado.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('tickets')
    .update({
      solution: cleanSolution,
      status: 'closed',
      closed_at: new Date().toISOString()
    })
    .eq('id', ticketId)
    .select(TICKET_SELECT)
    .single();

  if (error) throw new AppError(error.message, 500);
  return data;
}
