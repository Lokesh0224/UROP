import { Router } from 'express';
import { createIssue, getIssues, getIssueById, upvoteIssue, getLocationTree, checkDuplicates, searchReports } from '../controllers/issue.controller.js';
import { validateIssueId } from '../services/issueQuery.js';
import { getIssueEvents } from '../controllers/issueEvents.controller.js';
import { protect, requireRole, optionalAuth } from '../middleware/auth.js';

const router = Router();
router.param('id', (req, res, next, id) => {
  try { validateIssueId(id); next(); }
  catch { res.status(400).json({ message: 'Invalid issue ID.' }); }
});

router.get('/search', searchReports);
router.get('/locations', getLocationTree);
// /check-duplicates must be registered BEFORE /:id to prevent shadowing.
router.post('/check-duplicates', protect, checkDuplicates);
router.get('/', optionalAuth, getIssues);
router.get('/:id/events', getIssueEvents);
router.get('/:id', optionalAuth, getIssueById);
router.post('/', protect, requireRole('citizen'), createIssue);
router.post('/:id/upvote', protect, requireRole('citizen'), upvoteIssue);

export default router;
