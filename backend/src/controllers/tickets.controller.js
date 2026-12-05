import * as ticketsService from '../services/tickets.service.js';

export async function getTickets(req, res, next) {
  try {
    const tickets = await ticketsService.listTickets(req.user, {
      status: req.query.status,
      category_id: req.query.category_id,
      assigned_to: req.query.assigned_to,
      search: req.query.search
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
}

export async function postTicket(req, res, next) {
  try {
    const ticket = await ticketsService.createTicket(req.user, req.body, req.file);
    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function patchAssignTechnician(req, res, next) {
  try {
    const ticket = await ticketsService.assignTechnician(
      Number(req.params.id),
      req.body.technician_id,
      req.body.priority
    );
    res.json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function patchTicketStatus(req, res, next) {
  try {
    const ticket = await ticketsService.updateTicketStatus(
      Number(req.params.id),
      req.user,
      req.body.status
    );
    res.json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function patchTicketSolution(req, res, next) {
  try {
    const ticket = await ticketsService.registerSolution(
      Number(req.params.id),
      req.user,
      req.body.solution
    );
    res.json(ticket);
  } catch (err) {
    next(err);
  }
}
