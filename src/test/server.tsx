import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import type { Admin } from '../api/types';
import { createQueryClient } from '../app/queryClient';
import { routes } from '../app/routes';
import { Toaster } from '../components/Toaster';

export type Call = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: unknown;
};

export class Refuse {
  constructor(
    public status: number,
    public code: string,
    public message = code,
  ) {}
}

type Answer = unknown | ((call: Call) => unknown);

export const OWNER: Admin = {
  id: 'owner-id',
  role: 'super_admin',
  username: 'owner',
  display_name: 'Owner',
  must_change_password: false,
  permissions: ['delete_accounts', 'adjust_coins'],
};

export const MODERATOR: Admin = {
  id: 'mod-id',
  role: 'moderator',
  username: 'karim',
  display_name: 'Karim',
  must_change_password: false,
  permissions: [],
};

const EMPTY_PAGE = { items: [], total: 0 };

const QUIET: Record<string, Answer> = {
  'GET /admin/auth/csrf': { csrf_token: 'token-1' },
  'GET /admin/questions': EMPTY_PAGE,
  'GET /admin/questions/duplicates': EMPTY_PAGE,
  'GET /admin/rooms/live': [],
  'GET /notices': { maintenance: { on: false }, announcements: [] },
  'GET /admin/maintenance': {
    on: false,
    message_en: null,
    message_bn: null,
    running_games: 0,
    ready_games: 0,
    waiting_players: 0,
  },
  'GET /admin/categories': [],
  'GET /admin/staff': [],
  'GET /admin/audit': EMPTY_PAGE,
  'GET /admin/players/summary': {
    total: 2,
    deactivated: 0,
    joined_last_day: 1,
    joined_last_7_days: 2,
    active_last_day: 1,
    active_last_7_days: 2,
  },
  'GET /admin/stock': {
    repeat_mode: 'once',
    unused: 0,
    games_left: 0,
    games_with_full_mix_left: 0,
    games_per_day: 0,
    days_left: null,
    level: 'empty',
    suggest_once_per_player: false,
    categories: [],
  },
};

export function fakeServer(answers: Record<string, Answer>) {
  const calls: Call[] = [];
  const table = { ...QUIET, ...answers };
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const { pathname, search } = new URL(url);
    const method = init.method ?? 'GET';
    const call: Call = {
      method,
      path: pathname + search,
      headers: (init.headers ?? {}) as Record<string, string>,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
    };
    calls.push(call);
    const key = `${method} ${pathname}`;
    if (!(key in table)) {
      return Response.json({ error: { code: 'not_found', message: key } }, { status: 404 });
    }
    const found = table[key];
    const answer = typeof found === 'function' ? found(call) : found;
    if (answer instanceof Refuse) {
      return Response.json(
        { error: { code: answer.code, message: answer.message } },
        { status: answer.status },
      );
    }
    return answer === undefined ? new Response(null, { status: 204 }) : Response.json(answer);
  });
  const sent = (method: string, path: string) =>
    calls.filter((call) => call.method === method && call.path.split('?')[0] === path);
  return { calls, sent };
}

export function open(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Toaster>
        <RouterProvider router={router} />
      </Toaster>
    </QueryClientProvider>,
  );
  return router;
}
