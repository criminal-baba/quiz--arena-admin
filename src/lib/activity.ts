import type { Activity } from '../api/types';
import { number, plural } from './format';
import { PERMISSION_NAMES, roleName } from './roles';

const PLAIN: Record<string, string> = {
  'admin.created': 'Created an admin account',
  'admin.login': 'Signed in',
  'admin.test_login': 'Signed in with the test account',
  'admin.login_failed': 'A sign-in failed',
  'admin.logout': 'Signed out',
  'admin.reset': 'Reset an admin account',
  'admin.totp_enabled': 'Set up two-step sign-in',
  'category.created': 'Added a category',
  'category.updated': 'Changed a category',
  'duplicate.confirmed': 'Retired a duplicate question',
  'duplicate.dismissed': 'Kept two similar questions',
  'maintenance.off': 'Opened new games again',
  'maintenance.on': 'Paused new games',
  'player.activated': 'Reactivated a player',
  'player.deactivated': 'Deactivated a player',
  'question.approved': 'Approved a question',
  'question.change_approved': 'Approved a change to a question',
  'question.change_proposed': 'Suggested a change to a question',
  'question.change_rejected': 'Rejected a change to a question',
  'question.created': 'Added a question',
  'question.rejected': 'Rejected a question',
  'question.updated': 'Edited a question',
  'room.cancel_requested': 'Cancelled a room',
  'room.cancelled': 'A room was cancelled',
  'room.created': 'Opened a room',
  'room.questions_locked': 'Locked the questions of a room',
  'settings.updated': 'Changed the game settings',
  'staff.activated': 'Activated a staff account',
  'staff.deactivated': 'Deactivated a staff account',
  'staff.password_changed': 'Changed their password',
  'staff.reset': 'Reset a staff password',
};

export function describeActivity({ action, details }: Activity): string {
  const data = details ?? {};
  const text = (name: string) => (typeof data[name] === 'string' ? (data[name] as string) : '');
  const count = (name: string) => (typeof data[name] === 'number' ? (data[name] as number) : 0);
  const right = PERMISSION_NAMES[text('permission') as keyof typeof PERMISSION_NAMES];

  switch (action) {
    case 'announcement.created':
      return `Published an announcement: ${text('title_en')}`;
    case 'announcement.updated':
      return `Changed an announcement: ${text('title_en')}`;
    case 'announcement.removed':
      return `Removed an announcement: ${text('title_en')}`;
    case 'coins.adjusted': {
      const amount = count('amount');
      const verb = amount > 0 ? 'Added' : 'Removed';
      return `${verb} ${number(Math.abs(amount))} free coins: ${text('note')}`;
    }
    case 'permission.granted':
      return `Gave the right to ${right}`;
    case 'permission.revoked':
      return `Removed the right to ${right}`;
    case 'player.deactivated':
      return text('reason') ? `Deactivated a player: ${text('reason')}` : PLAIN[action];
    case 'questions.imported':
      return `Imported ${plural(count('imported'), 'question')}, ${plural(count('rejected'), 'row')} refused`;
    case 'simulator.filled':
      return `Filled a room with ${plural(count('bots'), 'bot')}`;
    case 'staff.created':
      return `Added a ${roleName(text('role')).toLowerCase()}`;
    default:
      return PLAIN[action] ?? action.replace(/[._]/g, ' ');
  }
}
