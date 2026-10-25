import { Router } from 'express';
import { createIssue, getIssues, getIssueById, upvoteIssue, getLocationTree, checkDuplicates } from '../controllers/issue.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/locations', getLocationTree);
// /check-duplicates must be registered BEFORE /:id to prevent shadowing.
router.post('/check-duplicates', protect, checkDuplicates);
router.get('/', getIssues);
router.get('/:id', getIssueById);
router.post('/', protect, createIssue);
router.post('/:id/upvote', protect, upvoteIssue);

export default router;
