import { Router } from 'express';
import { createIssue, getIssues, upvoteIssue, getLocationTree } from '../controllers/issue.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/locations', getLocationTree);
router.get('/', getIssues);
router.post('/', protect, createIssue);
router.post('/:id/upvote', protect, upvoteIssue);

export default router;
