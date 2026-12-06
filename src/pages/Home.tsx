import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { get } from '../api/client';
import type { Activity, Page } from '../api/types';
import { useDuplicates, useLiveRooms, useStock, useSummary, useWaiting } from '../app/data';
import { useMe } from '../app/session';
import { buttonClass } from '../components/buttonClass';
import { Loaded } from '../components/States';
import { stockLine, StockBars } from '../components/StockBars';
import { Bar, PageHeader, Panel, Stat, Switch } from '../components/ui';
import { useMaintenanceSwitch } from '../components/useMaintenanceSwitch';
import { describeActivity } from '../lib/activity';
import { ago, number, plural } from '../lib/format';
import { isAdmin, isSuper } from '../lib/roles';
import { roomStatus, roomTitle } from '../lib/rooms';

const ROOMS_SHOWN = 6;

const STUB_NOTCH = 'absolute size-6 rounded-full bg-surface';

function TicketCard({ main, stub }: { main: ReactNode; stub: ReactNode }) {
  return (
    <section
      aria-label="Right now"
      className="on-primary bg-strong enter flex flex-col overflow-hidden rounded-ticket text-on-primary md:flex-row"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-6 py-6 sm:px-8">{main}</div>
      <div className="relative flex flex-col justify-center gap-3 border-t-3 border-dashed border-on-primary px-6 py-6 sm:px-8 md:w-72 md:flex-none md:border-t-0 md:border-l-3">
        <span aria-hidden className={`${STUB_NOTCH} -top-3.5 -left-3 md:-top-3 md:-left-3.5`} />
        <span
          aria-hidden
          className={`${STUB_NOTCH} -top-3.5 -right-3 md:top-auto md:right-auto md:-bottom-3 md:-left-3.5`}
        />
        {stub}
      </div>
    </section>
  );
}

function RightNow() {
  const me = useMe();
  const rooms = useLiveRooms(true);
  const maintenance = useMaintenanceSwitch(true);
  const live = rooms.data ?? [];
  const players = live.reduce((total, room) => total + room.real_players, 0);

  return (
    <>
      <TicketCard
        main={
          <>
            <div className="flex items-center gap-2 text-strong font-bold">
              <span aria-hidden className="breathe size-2.5 rounded-full bg-accent" />
              Right now
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-big font-bold">{rooms.data ? number(players) : '…'}</span>
              <span className="text-heading font-bold">
                {players === 1 ? 'player' : 'players'} in {plural(live.length, 'room')}
              </span>
            </div>
            {live.length === 0 ? (
              <p>{rooms.isError ? 'Rooms could not be loaded.' : 'No rooms are open.'}</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {live.slice(0, ROOMS_SHOWN).map((room) => (
                  <Link
                    key={room.id}
                    to="/rooms"
                    className="glow flex flex-col gap-1.5 rounded-control border-2 border-on-primary/35 px-3 py-2.5"
                  >
                    <span className="flex justify-between gap-2 font-bold">
                      <span className="truncate">{roomTitle(room)}</span>
                      <span>
                        {room.seats_taken}/{room.size}
                      </span>
                    </span>
                    <Bar share={room.seats_taken / room.size} tone="accent" height="h-1.5" />
                    <span className="text-small">{roomStatus(room)}</span>
                  </Link>
                ))}
              </div>
            )}
          </>
        }
        stub={
          <>
            <div className="text-strong font-bold">New games</div>
            <div className="text-big font-bold">{maintenance.on ? 'Paused' : 'Open'}</div>
            <div>
              {maintenance.on ? 'No new games. Running games finish.' : 'Players can join rooms.'}
            </div>
            {isSuper(me) ? (
              <Switch
                large
                label="Pause new games"
                checked={maintenance.on}
                disabled={!maintenance.ready}
                onChange={maintenance.toggle}
                className="self-start"
              >
                Pause new games
              </Switch>
            ) : (
              <div className="text-small">Only the super admin can pause games.</div>
            )}
          </>
        }
      />
      {maintenance.dialog}
    </>
  );
}

function MyQueue() {
  const waiting = useWaiting();
  return (
    <TicketCard
      main={
        <>
          <div className="text-strong font-bold">Waiting for approval</div>
          <div className="text-big font-bold">
            {waiting.data ? number(waiting.data.total) : '…'}
          </div>
          <p>An admin checks each question before players see it.</p>
        </>
      }
      stub={
        <Link to="/questions?add=1" className={buttonClass({ variant: 'accent', size: 'xl' })}>
          Add a question
        </Link>
      }
    />
  );
}

function Players() {
  const summary = useSummary();
  const facts = summary.data;
  const show = (value: number | undefined) => (value === undefined ? '…' : number(value));
  const cards = [
    { label: 'Players', value: show(facts?.total), note: 'All accounts' },
    {
      label: 'Joined today',
      value: show(facts?.joined_last_day),
      note: `${show(facts?.joined_last_7_days)} in 7 days`,
    },
    {
      label: 'Active today',
      value: show(facts?.active_last_day),
      note: `${show(facts?.active_last_7_days)} in 7 days`,
    },
    { label: 'Deactivated', value: show(facts?.deactivated), note: 'Cannot sign in' },
  ];
  return (
    <div className="enter-late grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <Link key={card.label} to="/players" className="lift rounded-panel bg-tint p-5">
          <Stat {...card} />
        </Link>
      ))}
    </div>
  );
}

function Need({
  to,
  count,
  title,
  text,
  action,
  warn = false,
}: {
  to: string;
  count: number | undefined;
  title: string;
  text: string;
  action: string;
  warn?: boolean;
}) {
  return (
    <li className="flex flex-1 border-t border-line first:border-t-0">
      <Link to={to} className="wash flex w-full items-center gap-4 rounded-chip px-2 py-3">
        <span
          className={`w-12 flex-none text-center text-title font-bold ${
            warn ? 'text-warning-ink' : 'text-primary'
          }`}
        >
          {count === undefined ? '…' : number(count)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{title}</span>
          <span className="block text-small text-muted">{text}</span>
        </span>
        <span className="font-bold text-primary">{action}</span>
      </Link>
    </li>
  );
}

function NeedsYou() {
  const waiting = useWaiting();
  const duplicates = useDuplicates(true);
  const stock = useStock();
  const low = stock.data?.categories.filter((category) => category.level !== 'ok');
  return (
    <Panel title="Needs you">
      <ul className="flex flex-1 flex-col">
        <Need
          to="/questions"
          count={waiting.data?.total}
          title="Questions to approve"
          text="Added or changed by moderators"
          action="Review"
        />
        <Need
          to="/questions?tab=duplicates"
          count={duplicates.data?.total}
          title="Possible duplicates"
          text="Pairs that look alike"
          action="Compare"
        />
        <Need
          to="/questions?tab=stock"
          count={low?.length}
          title="Categories running low"
          text={low?.map((category) => category.name_en).join(', ') || 'All have enough'}
          action="See stock"
          warn
        />
      </ul>
    </Panel>
  );
}

function MyActivity() {
  const activity = useQuery({
    queryKey: ['activity', 'mine'],
    queryFn: () => get<Page<Activity>>('/admin/audit?limit=5'),
  });
  return (
    <Panel
      title="Your recent activity"
      action={
        <Link to="/activity" className="font-bold text-primary">
          See all
        </Link>
      }
    >
      <Loaded query={activity}>
        {(page) => (
          <ul>
            {page.items.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-3 border-t border-line py-2">
                <span>{describeActivity(entry)}</span>
                <span className="flex-none text-small text-muted">{ago(entry.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </Panel>
  );
}

function QuestionStock() {
  const stock = useStock();
  return (
    <Panel
      title="Question stock"
      action={
        <Link to="/questions?tab=stock" className="font-bold text-primary">
          See all
        </Link>
      }
    >
      <Loaded query={stock}>
        {(data) => (
          <>
            <p className="text-muted">{stockLine(data)}</p>
            <StockBars stock={data} />
          </>
        )}
      </Loaded>
    </Panel>
  );
}

export function Home() {
  const admin = isAdmin(useMe());
  return (
    <>
      <PageHeader title="Home" />
      {admin ? <RightNow /> : <MyQueue />}
      <Players />
      <div className="enter-later grid gap-6 lg:grid-cols-2">
        {admin ? <NeedsYou /> : <MyActivity />}
        <QuestionStock />
      </div>
    </>
  );
}
