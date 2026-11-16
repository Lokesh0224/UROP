import { describe, expect, it } from 'vitest';
import { PublicIssueEvent } from '../types';
import { publicEventLabel } from './publicEventLabels';
const base = { actorRole: 'government' as const, createdAt: '2026-01-01' };
describe('public timeline labels', () => {
  it.each([
    [{ ...base, type: 'created' }, 'Reported'],
    [{ ...base, type: 'official_comment' }, 'Government update'],
    [{ ...base, type: 'resolution' }, 'Marked as resolved'],
    [{ ...base, type: 'status_change', fromStatus: 'Reported', toStatus: 'Acknowledged' }, 'Government changed status from Reported to Acknowledged'],
    [{ ...base, type: 'status_change' }, 'Government changed the status'],
    [{ ...base, type: 'official_comment', actorRole: 'citizen' }, 'Report update'],
  ] as const)('labels $0.type', (event, expected) => expect(publicEventLabel(event as PublicIssueEvent)).toBe(expected));
});
