import * as usersService from '../services/users.service.js';

export async function getMe(req, res) {
  res.json(req.user);
}

export async function getUsers(req, res, next) {
  try {
    const users = await usersService.listUsers();
    res.json(users);
  } catch (err) {
    next(err);
  }
}

export async function getTechnicians(req, res, next) {
  try {
    const technicians = await usersService.listTechnicians();
    res.json(technicians);
  } catch (err) {
    next(err);
  }
}

export async function postUser(req, res, next) {
  try {
    const user = await usersService.createUser(req.body);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}
