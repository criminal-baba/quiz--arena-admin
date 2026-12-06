import { describe, expect, it } from 'vitest';
import type { Activity } from '../api/types';
import { describeActivity } from './activity';
import { ago, initials, looksLikePhone, playTime, signed } from './format';

const now = new Date('2026-12-04T12:00:00Z');

const entry = (action: string, details: Activity['details'] = null): Activity => ({
  id: '1',
  actor_user_id: null,
  actor_name: null,
  actor_role: null,
  action,
  target_type: null,
  details,
  created_at: now.toISOString(),
});

describe('formatting', () => {
  it('says how long ago', () => {
    expect(ago(null, now)).toBe('Not yet');
    expect(ago('2026-12-04T11:58:00Z', now)).toBe('2 min ago');
    expect(ago('2026-12-04T09:00:00Z', now)).toBe('3 hours ago');
    expect(ago('2026-12-03T09:00:00Z', now)).toBe('Yesterday');
  });

  it('shortens names, times and amounts', () => {
    expect(initials('Nusrat Jahan')).toBe('NJ');
    expect(initials('karim')).toBe('KA');
    expect(playTime(912)).toBe('15 min');
    expect(playTime(4000)).toBe('1 h 7 min');
    expect(signed(1000)).toBe('+1,000');
    expect(signed(-10)).toBe('-10');
  });

  it('tells a phone number from a name', () => {
    expect(looksLikePhone('+880 1700 000001')).toBe(true);
    expect(looksLikePhone('Rafi')).toBe(false);
  });

  it('writes activity in plain words', () => {
    expect(describeActivity(entry('coins.adjusted', { amount: -20, note: 'mistake' }))).toBe(
      'Removed 20 free coins: mistake',
    );
    expect(describeActivity(entry('permission.granted', { permission: 'adjust_coins' }))).toBe(
      'Gave the right to adjust coins',
    );
    expect(describeActivity(entry('something.new'))).toBe('something new');
  });
});
