import { signUpload } from '../middleware/signUpload.js';
import { createEvidenceUpload } from '../middleware/evidenceUpload.js';
import { getUploadsDirectory } from '../services/uploads.js';
import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import { createGovernmentLoginLimit, createGovernmentIpLoginLimit } from '../middleware/governmentLoginLimit.js';
import { loginGovernment, listIssues, viewIssue, updateStatus, comment, resolve } from '../controllers/government.controller.js';

export function createGovernmentRouter(directory = getUploadsDirectory()) {
  const router = Router();
  router.post('/auth/login', createGovernmentIpLoginLimit(), createGovernmentLoginLimit(), loginGovernment);
  router.use(protect, requireRole('government'));
  router.post('/uploads/evidence/sign', signUpload('evidence'));
  router.post('/uploads/evidence', ...createEvidenceUpload(directory));
  router.get('/issues', listIssues);
  router.get('/issues/:id', viewIssue);
  router.patch('/issues/:id/status', updateStatus);
  router.post('/issues/:id/comments', comment);
  router.post('/issues/:id/resolve', resolve);
  return router;
}
export default createGovernmentRouter();
