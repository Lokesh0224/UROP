import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { governmentLogin } from '../services/governmentAuth.js';
import { governmentEvents, governmentIssueById, IssueApiError, listGovernmentIssues } from '../services/issueQuery.js';
import { addOfficialComment, changeIssueStatus, resolveIssue } from '../services/issueWorkflow.js';

// Service errors are safe client messages; unexpected errors never expose driver details.
export const governmentHandler = (action: (req: AuthenticatedRequest) => Promise<unknown>, status = 200) =>
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction): Promise<void> => {
    try { res.status(status).json(await action(req)); }
    catch (error) {
      if (error instanceof IssueApiError) res.status(error.status).json({ message: error.message });
      else { console.error('Government issue operation failed.'); res.status(500).json({ message: 'Could not complete issue operation.' }); }
    }
  };
export const loginGovernment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await governmentLogin(req.body?.email, req.body?.password);
    if (result) { res.status(200).json(result); return; }
  } catch { console.error('Government login failed.'); }
  res.status(401).json({ message: 'Invalid email or password' });
};
export const listIssues = governmentHandler(req => listGovernmentIssues(req.query));
export const viewIssue = governmentHandler(async req => ({
  issue: await governmentIssueById(req.params.id), events: await governmentEvents(req.params.id),
}));
export const updateStatus = governmentHandler(async req => {
  await changeIssueStatus(req.params.id, req.user._id, req.body);
  return { issue: await governmentIssueById(req.params.id) };
});
export const comment = governmentHandler(async req => {
  const event = await addOfficialComment(req.params.id, req.user._id, req.body);
  return { event: { type: event.type, message: event.message, actorRole: event.actorRole, createdAt: event.createdAt } };
}, 201);
export const resolve = governmentHandler(async req => {
  await resolveIssue(req.params.id, req.user._id, req.body, req.app.locals.uploadsDirectory);
  return { issue: await governmentIssueById(req.params.id) };
});
