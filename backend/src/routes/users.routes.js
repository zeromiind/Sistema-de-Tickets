import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/roles.js';
import {
  getMe,
  getUsers,
  getTechnicians,
  postUser
} from '../controllers/users.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.get('/', requireRole('admin'), getUsers);
router.get('/technicians', requireRole('admin'), getTechnicians);
router.post('/', requireRole('admin'), postUser);

export default router;
