import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeServer, MODERATOR, open, OWNER, Refuse } from '../test/server';

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('signing in', () => {
  it('asks for the password, then the code', async () => {
    let signedIn = false;
    const server = fakeServer({
      'GET /admin/me': () => (signedIn ? OWNER : new Refuse(401, 'not_authenticated')),
      'POST /admin/auth/login': () => {
        signedIn = true;
        return { status: 'authenticated', admin: OWNER, csrf_token: 'token-2', setup_token: null };
      },
    });
    open();
    await screen.findByRole('heading', { name: 'Quiz Arena staff' });
    type('Username', 'owner');
    type('Password', 'a-long-password');
    press('Continue');
    expect(server.sent('POST', '/admin/auth/login')).toHaveLength(0);
    type('6-digit code', '123456');
    press('Sign in');
    await screen.findByRole('navigation', { name: 'Main' });
    expect(server.sent('POST', '/admin/auth/login')[0].body).toEqual({
      username: 'owner',
      password: 'a-long-password',
      totp_code: '123456',
    });
  });

  it('shows the setup key the first time', async () => {
    fakeServer({
      'GET /admin/me': new Refuse(401, 'not_authenticated'),
      'POST /admin/auth/login': {
        status: 'totp_setup_required',
        admin: null,
        csrf_token: null,
        setup_token: 'setup-token-1',
      },
      'POST /admin/auth/totp/setup': { secret: 'ABCDEFGH', provisioning_uri: 'otpauth://x' },
    });
    open();
    await screen.findByRole('heading', { name: 'Quiz Arena staff' });
    type('Username', 'owner');
    type('Password', 'a-long-password');
    press('Continue');
    press('First time? Set up two-step sign-in');
    expect(await screen.findByText('ABCD EFGH')).toBeInTheDocument();
  });

  it('forces a new password before anything else', async () => {
    fakeServer({ 'GET /admin/me': { ...OWNER, must_change_password: true } });
    open('/staff');
    await screen.findByRole('heading', { name: 'Set your own password' });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});

describe('roles', () => {
  it('gives a moderator four screens and no admin pages', async () => {
    const server = fakeServer({ 'GET /admin/me': MODERATOR });
    const router = open('/staff');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(server.sent('GET', '/admin/rooms/live')).toHaveLength(0);
    expect(server.sent('GET', '/admin/maintenance')).toHaveLength(0);
    expect(server.sent('GET', '/admin/questions/duplicates')).toHaveLength(0);
  });

  it('lets only the super admin pause games', async () => {
    fakeServer({ 'GET /admin/me': { ...OWNER, role: 'admin', permissions: [] } });
    open();
    expect(await screen.findByText('Only the super admin can pause games.')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('keeps rights switches off for people who cannot give them', async () => {
    const person = (id: string, role: string) => ({
      id,
      username: id,
      display_name: '',
      role,
      is_active: true,
      two_factor_set_up: true,
      must_change_password: false,
      permissions: [],
      created_at: '2026-12-01T00:00:00Z',
    });
    fakeServer({
      'GET /admin/me': { ...OWNER, id: 'nadia', role: 'admin', permissions: ['adjust_coins'] },
      'GET /admin/staff': [person('nadia', 'admin'), person('tuli', 'moderator')],
    });
    open('/staff');
    expect(await screen.findByRole('switch', { name: 'adjust coins for tuli' })).toBeEnabled();
    expect(screen.getByRole('switch', { name: 'delete accounts for tuli' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'adjust coins for nadia' })).toBeDisabled();
  });
});

describe('player coins', () => {
  const player = {
    id: 'p1',
    display_name: 'Rafi Ahmed',
    phone: '+8801700000001',
    email: null,
    is_active: true,
    joined_at: '2026-11-12T00:00:00Z',
    last_active_at: null,
    games_played: 0,
    wins: 0,
    losses: 0,
    play_seconds: 0,
    coins_spent: 0,
    coin_balance: 100,
  };

  it('checks the amount and reuses the retry key for the same change', async () => {
    let tries = 0;
    const server = fakeServer({
      'GET /admin/me': OWNER,
      'GET /admin/players': { items: [player], total: 1 },
      'GET /admin/players/p1': { ...player, recent_games: [], coin_entries: [] },
      'POST /admin/players/p1/coins': () => {
        tries += 1;
        return tries === 1 ? new Refuse(500, 'internal', 'Try later.') : { balance: 130 };
      },
    });
    open('/players');
    fireEvent.click(await screen.findByRole('button', { name: 'Rafi Ahmed' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Add or remove coins' }));
    type('Amount', '-500');
    type('Note', 'Contest gift');
    press('Save change');
    expect(screen.getByRole('alert')).toHaveTextContent('has only 100');
    expect(server.sent('POST', '/admin/players/p1/coins')).toHaveLength(0);

    type('Amount', '30');
    press('Save change');
    await screen.findByText('Try later.');
    press('Save change');
    expect(await screen.findByText('Balance is now 130')).toBeInTheDocument();
    const [first, second] = server.sent('POST', '/admin/players/p1/coins');
    expect(first.headers['Idempotency-Key']).toBe(second.headers['Idempotency-Key']);
  });
});

describe('questions', () => {
  const question = {
    id: 'q1',
    subcategory_id: 's1',
    difficulty: 'easy',
    kind: 'normal',
    expires_on: null,
    admin_pick: false,
    text_en: 'Which planet is red?',
    text_bn: 'কোন গ্রহ লাল?',
    options_en: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
    options_bn: ['শুক্র', 'মঙ্গল', 'বৃহস্পতি', 'শনি'],
    correct_index: 1,
    status: 'pending',
    is_sample: false,
    created_by: 'mod-id',
    proposed_changes: null,
    proposed_by: null,
    used_at: null,
    created_at: '2026-12-04T00:00:00Z',
  };

  it('lets an admin approve a waiting question', async () => {
    const server = fakeServer({
      'GET /admin/me': OWNER,
      'GET /admin/questions': { items: [question], total: 1 },
      'POST /admin/questions/q1/approve': { ...question, status: 'active' },
    });
    open('/questions');
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Question approved')).toBeInTheDocument();
    expect(server.sent('POST', '/admin/questions/q1/approve')).toHaveLength(1);
  });

  it('gives a moderator no approve button', async () => {
    fakeServer({
      'GET /admin/me': MODERATOR,
      'GET /admin/questions': { items: [question], total: 1 },
    });
    open('/questions');
    await screen.findByRole('heading', { name: 'Which planet is red?' });
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });
});

describe('every screen', () => {
  const answers = {
    'GET /admin/me': OWNER,
    'GET /admin/players': { items: [], total: 0 },
    'GET /admin/announcements': { items: [], total: 0 },
    'GET /admin/reports/coins': {
      since: '2026-11-28',
      until: '2026-12-04',
      totals: {
        signup_given: 0,
        entry_charged: 0,
        entry_refunded: 0,
        staff_added: 0,
        staff_removed: 0,
        given: 0,
        spent: 0,
      },
      days: [],
      staff: [],
      held_by_players: 0,
    },
    'GET /admin/settings/game': {
      repeat_mode: 'once',
      admin_pick_slots: 0,
      private_games_per_day: 100,
      low_stock_days: 14,
      low_stock_minimum: 30,
      busy_games_per_day: 50,
      updated_at: '2026-12-04T00:00:00Z',
    },
  };

  it.each([
    ['/', 'Home'],
    ['/players', 'Players'],
    ['/questions', 'Questions'],
    ['/questions?tab=stock', 'Questions'],
    ['/questions?tab=categories', 'Questions'],
    ['/questions?tab=all', 'Questions'],
    ['/rooms', 'Rooms'],
    ['/news', 'News and pause'],
    ['/coins', 'Coins'],
    ['/staff', 'Staff'],
    ['/activity', 'Activity'],
    ['/settings', 'Game settings'],
  ])('opens %s', async (path, title) => {
    fakeServer(answers);
    open(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Loading…')).not.toBeInTheDocument());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
