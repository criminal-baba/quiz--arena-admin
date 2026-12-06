import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get, post, query } from '../api/client';
import { errorText } from '../api/errorText';
import type { Page, Player, PlayerDetail } from '../api/types';
import { useSummary } from '../app/data';
import { useMe } from '../app/session';
import { controlClass } from '../components/controlClass';
import { Loaded, Pager } from '../components/States';
import { Avatar, PageHeader, Segmented, Table } from '../components/ui';
import { ago, initials, looksLikePhone, number, plural, playTime } from '../lib/format';
import { isAdmin } from '../lib/roles';
import { useDebounced } from '../lib/useDebounced';
import { PlayerDrawer } from './PlayerDrawer';

const LIMIT = 25;
const COLUMNS =
  'grid-cols-[minmax(13rem,2fr)_repeat(3,minmax(3.5rem,1fr))_repeat(3,minmax(5rem,1fr))_minmax(6.5rem,1fr)]';
const HEADS = ['Player', 'Games', 'Won', 'Lost', 'Play time', 'Spent', 'Free coins', 'Last active'];

type Status = 'all' | 'active' | 'deactivated';
type Sort = 'last_active' | 'joined';

function Row({ player, onOpen }: { player: Player; onOpen: () => void }) {
  return (
    <div
      role="row"
      className={`wash relative grid items-center gap-3 border-t border-line px-5 py-2.5 ${COLUMNS}`}
    >
      <span role="cell" className="flex min-w-0 items-center gap-3">
        <Avatar text={initials(player.display_name)} />
        <span className="min-w-0 leading-tight">
          <button
            type="button"
            onClick={onOpen}
            className="block max-w-full truncate border-0 bg-transparent p-0 text-left font-bold after:absolute after:inset-0"
          >
            {player.display_name}
          </button>
          {!player.is_active && (
            <span className="block text-small font-bold text-danger">Deactivated</span>
          )}
        </span>
      </span>
      <span role="cell">{number(player.games_played)}</span>
      <span role="cell">{number(player.wins)}</span>
      <span role="cell">{number(player.losses)}</span>
      <span role="cell">{playTime(player.play_seconds)}</span>
      <span role="cell">{number(player.coins_spent)}</span>
      <span role="cell" className="font-bold">
        {number(player.coin_balance)}
      </span>
      <span role="cell" className="text-small text-muted">
        {ago(player.last_active_at)}
      </span>
    </div>
  );
}

function Rows({
  players,
  empty,
  onOpen,
}: {
  players: Player[];
  empty: string;
  onOpen: (id: string) => void;
}) {
  return (
    <Table label="Players" columns={COLUMNS} heads={HEADS} minWidth="min-w-215">
      {players.map((player) => (
        <Row key={player.id} player={player} onOpen={() => onOpen(player.id)} />
      ))}
      {players.length === 0 && (
        <div className="border-t border-line p-8 text-center text-muted">{empty}</div>
      )}
    </Table>
  );
}

function PhoneResult({ phone, onOpen }: { phone: string; onOpen: (id: string) => void }) {
  const found = useQuery({
    queryKey: ['player-lookup', phone],
    queryFn: () => post<PlayerDetail>('/admin/players/lookup', { phone }),
  });
  if (found.isError) {
    return <Rows players={[]} empty={errorText(found.error)} onOpen={onOpen} />;
  }
  return (
    <Loaded query={found}>
      {(player) => <Rows players={[player]} empty="" onOpen={onOpen} />}
    </Loaded>
  );
}

export function Players() {
  const admin = isAdmin(useMe());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [sort, setSort] = useState<Sort>('last_active');
  const [offset, setOffset] = useState(0);
  const [chosen, setChosen] = useState('');
  const wanted = useDebounced(search.trim());
  const byPhone = admin && looksLikePhone(wanted);
  const name = wanted.length >= 2 && !byPhone ? wanted : undefined;
  const summary = useSummary();

  const path = query('/admin/players', {
    search: name,
    status: status === 'all' ? undefined : status,
    sort,
    limit: LIMIT,
    offset,
  });
  const players = useQuery({
    queryKey: ['players', path],
    queryFn: () => get<Page<Player>>(path),
    placeholderData: keepPreviousData,
    enabled: !byPhone,
  });

  const from = <T,>(set: (value: T) => void) => {
    return (value: T) => {
      set(value);
      setOffset(0);
    };
  };

  return (
    <>
      <PageHeader title="Players">
        {summary.data && (
          <span className="text-muted">{plural(summary.data.total, 'player')} in all</span>
        )}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search players"
          placeholder={admin ? 'Search by name or full phone number' : 'Search by name'}
          maxLength={50}
          value={search}
          onChange={(event) => from(setSearch)(event.target.value)}
          className={`${controlClass} flex-1 basis-60`}
        />
        <Segmented<Status>
          label="Status"
          value={status}
          onChange={from(setStatus)}
          options={[
            { value: 'all', label: 'All' },
            { value: 'active', label: 'Active' },
            { value: 'deactivated', label: 'Deactivated' },
          ]}
        />
        <Segmented<Sort>
          label="Sort"
          value={sort}
          onChange={from(setSort)}
          options={[
            { value: 'last_active', label: 'Last active' },
            { value: 'joined', label: 'Newest' },
          ]}
        />
      </div>
      {byPhone ? (
        <PhoneResult phone={wanted} onOpen={setChosen} />
      ) : (
        <Loaded query={players}>
          {(page) => (
            <>
              <Rows
                players={page.items}
                empty={name ? 'No player has that name.' : 'No players here yet.'}
                onOpen={setChosen}
              />
              <Pager offset={offset} limit={LIMIT} total={page.total} onChange={setOffset} />
            </>
          )}
        </Loaded>
      )}
      {chosen && <PlayerDrawer id={chosen} onClose={() => setChosen('')} />}
    </>
  );
}
