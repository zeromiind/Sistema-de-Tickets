import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/roles.js';
import { getCategories, postCategory } from '../controllers/categories.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getCategories);
router.post('/', requireRole('admin'), postCategory);

export default router;
