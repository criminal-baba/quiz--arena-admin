import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, LogOut, Menu, Ticket, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { post, setCsrfToken } from '../api/client';
import { useDuplicates, useLiveRooms, useNotices, useWaiting } from '../app/data';
import { screensFor } from '../app/screens';
import { ME_KEY } from '../app/queryClient';
import { useMe } from '../app/session';
import { useAction } from '../app/useAction';
import { initials, number } from '../lib/format';
import { isAdmin, ROLE_NAMES } from '../lib/roles';
import { PasswordDialog } from './PasswordDialog';
import { Avatar } from './ui';

const FOOT_BUTTON =
  'glow flex min-h-11 items-center justify-center gap-2 rounded-chip border-0 bg-transparent text-small font-bold text-on-primary';

export function Shell() {
  const me = useMe();
  const admin = isAdmin(me);
  const client = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [changing, setChanging] = useState(false);
  const [open, setOpen] = useState(false);

  const waiting = useWaiting();
  const duplicates = useDuplicates(admin);
  const rooms = useLiveRooms(admin);
  const notices = useNotices();
  const badges: Record<string, number> = {
    '/questions': (waiting.data?.total ?? 0) + (duplicates.data?.total ?? 0),
    '/rooms': rooms.data?.length ?? 0,
  };

  const signOut = useAction(() => post('/admin/auth/logout'), {
    after: () => {
      setCsrfToken(null);
      navigate('/');
      client.setQueryData(ME_KEY, null);
      client.removeQueries({ predicate: (item) => item.queryKey[0] !== 'me' });
    },
  });

  const name = me.display_name || me.username;

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="on-primary bg-side flex flex-none flex-col gap-5 px-3 py-3 text-on-primary lg:sticky lg:top-0 lg:h-dvh lg:w-58 lg:overflow-y-auto lg:py-6">
        <div className="flex items-center gap-2.5 px-3">
          <Ticket aria-hidden className="size-7 text-accent" strokeWidth={2.5} />
          <span className="flex-1 text-heading font-bold">Quiz Arena</span>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={`${FOOT_BUTTON} px-3 lg:hidden`}
          >
            {open ? (
              <X aria-hidden className="size-5" strokeWidth={2.5} />
            ) : (
              <Menu aria-hidden className="size-5" strokeWidth={2.5} />
            )}
            Menu
          </button>
        </div>
        <nav
          aria-label="Main"
          className={`grid-cols-2 gap-1 sm:grid-cols-3 lg:grid lg:grid-cols-1 ${open ? 'grid' : 'hidden'}`}
        >
          {screensFor(me).map(({ path, name: screen, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-chip px-3 ${
                  isActive ? 'bg-surface font-bold text-primary-deep' : 'glow text-on-primary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon aria-hidden className="size-5 flex-none" strokeWidth={2.5} />
                  <span className="min-w-0 flex-1">{screen}</span>
                  {badges[path] > 0 && (
                    <span
                      className={`min-w-6 rounded-chip px-1.5 text-center text-small ${
                        isActive ? 'bg-accent text-on-accent' : 'bg-primary-deep'
                      }`}
                    >
                      {number(badges[path])}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div
          className={`mt-auto flex-col gap-2 border-t-3 border-dashed border-on-primary/45 px-1 pt-3 lg:flex ${open ? 'flex' : 'hidden'}`}
        >
          <div className="flex items-center gap-3 px-2">
            <Avatar accent text={initials(name)} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-bold">{name}</span>
              <span className="block truncate text-small">{ROLE_NAMES[me.role]}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button type="button" onClick={() => setChanging(true)} className={FOOT_BUTTON}>
              <KeyRound aria-hidden className="size-4.5" strokeWidth={2.5} />
              Password
            </button>
            <button type="button" onClick={() => signOut.mutate()} className={FOOT_BUTTON}>
              <LogOut aria-hidden className="size-4.5" strokeWidth={2.5} />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-8">
        <div key={pathname} className="enter mx-auto flex max-w-280 flex-col gap-6">
          {notices.data?.maintenance.on && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-control border-2 border-warning-edge bg-warning px-4 py-3 font-bold text-warning-ink"
            >
              <TriangleAlert aria-hidden className="size-5 flex-none" strokeWidth={2.5} />
              New games are paused. Players cannot join.
            </div>
          )}
          <Outlet />
        </div>
      </main>
      {changing && <PasswordDialog onClose={() => setChanging(false)} />}
    </div>
  );
}
