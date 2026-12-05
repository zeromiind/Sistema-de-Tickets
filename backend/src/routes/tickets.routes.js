import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/roles.js';
import { uploadImage } from '../middlewares/upload.js';
import {
  getTickets,
  postTicket,
  patchAssignTechnician,
  patchTicketStatus,
  patchTicketSolution
} from '../controllers/tickets.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getTickets);
router.post('/', uploadImage.single('image'), postTicket);
router.patch('/:id/assign', requireRole('admin'), patchAssignTechnician);
router.patch('/:id/status', requireRole('technician', 'admin'), patchTicketStatus);
router.patch('/:id/solution', requireRole('technician', 'admin'), patchTicketSolution);

export default router;
