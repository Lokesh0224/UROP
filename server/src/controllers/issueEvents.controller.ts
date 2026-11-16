import { governmentHandler } from './government.controller.js';
import { citizenEvents } from '../services/issueQuery.js';

export const getIssueEvents = governmentHandler(req => citizenEvents(req.params.id));
