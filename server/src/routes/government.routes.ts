import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import { createGovernmentLoginLimit } from '../middleware/governmentLoginLimit.js';
import { loginGovernment, listIssues, viewIssue, updateStatus, comment, resolve } from '../controllers/government.controller.js';

const router = Router();
router.post('/auth/login', createGovernmentLoginLimit(), loginGovernment);
router.use(protect, requireRole('government'));
router.get('/issues', listIssues);
router.get('/issues/:id', viewIssue);
router.patch('/issues/:id/status', updateStatus);
router.post('/issues/:id/comments', comment);
router.post('/issues/:id/resolve', resolve);
export default router;
