import { describe, expect, it } from 'vitest';
import { selectVisibleIssue } from './mapSelection';

const issues = [{ id: 'road', category: 'pothole' }, { id: 'waste', category: 'garbage' }, { id: 'water', category: 'water' }];
describe('filtered map selection', () => {
  it('replaces a hidden road selection when sanitation is chosen', () => {
    const result = selectVisibleIssue(issues, 'garbage', 'road');
    expect(result.visible.map((issue) => issue.id)).toEqual(['waste']);
    expect(result.selected?.id).toBe('waste');
  });
  it('preserves a selection still visible', () => expect(selectVisibleIssue(issues, 'all', 'water').selected?.id).toBe('water'));
  it('clears details when no category matches', () => expect(selectVisibleIssue(issues, 'unknown', 'road')).toEqual({ visible: [], selected: null }));
  it('handles an empty feed', () => expect(selectVisibleIssue([], 'all', 'road').selected).toBeNull());
  it('falls back when a selected record disappears', () => expect(selectVisibleIssue(issues.slice(1), 'all', 'road').selected?.id).toBe('waste'));
});
