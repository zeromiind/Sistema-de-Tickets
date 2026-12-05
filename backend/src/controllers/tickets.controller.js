import * as ticketsService from '../services/tickets.service.js';

export async function getTickets(req, res, next) {
  try {
    const tickets = await ticketsService.listTickets(req.user, req.query.status);
    res.json(tickets);
  } catch (err) {
    next(err);
  }
}

export async function postTicket(req, res, next) {
  try {
    const ticket = await ticketsService.createTicket(req.user, req.body);
    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function patchAssignTechnician(req, res, next) {
  try {
    const ticket = await ticketsService.assignTechnician(
      Number(req.params.id),
      req.body.technician_id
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
