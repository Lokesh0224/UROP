import { PublicIssueEvent } from '../types';

export function publicEventLabel(event: PublicIssueEvent): string {
  switch (event.type) {
    case 'created': return 'Reported';
    case 'official_comment': return event.actorRole === 'government' ? 'Government update' : 'Report update';
    case 'resolution': return 'Marked as resolved';
    case 'status_change': {
      const actor = event.actorRole === 'government' ? 'Government' : 'Citizen';
      return event.fromStatus && event.toStatus ? `${actor} changed status from ${event.fromStatus} to ${event.toStatus}` : `${actor} changed the status`;
    }
  }
}
