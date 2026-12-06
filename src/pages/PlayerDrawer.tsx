import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState } from 'react';
import { get, newKey, patch, post } from '../api/client';
import { errorText } from '../api/errorText';
import type { CoinEntry, PlayerDetail } from '../api/types';
import { useMe } from '../app/session';
import { useAction } from '../app/useAction';
import { Dialog, Drawer } from '../components/Dialog';
import { Field, Input } from '../components/fields';
import { Loaded } from '../components/States';
import { Button, Chip, Notches, Stat } from '../components/ui';
import { ago, date, dateTime, number, playTime, signed } from '../lib/format';
import { can, isAdmin } from '../lib/roles';

function entryText(entry: CoinEntry) {
  const room = entry.room_size ? `a ${entry.room_size}-player room` : 'a room';
  switch (entry.kind) {
    case 'signup_grant':
      return 'Free coins at sign-up';
    case 'entry_charge':
      return `Entry to ${room}`;
    case 'entry_refund':
      return `Refund from ${room}`;
    default:
      return `${entry.amount > 0 ? 'Added' : 'Removed'} by staff${entry.note ? `: ${entry.note}` : ''}`;
  }
}

function CoinsDialog({ player, onClose }: { player: PlayerDetail; onClose: () => void }) {
  const me = useMe();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const [keys] = useState(() => new Map<string, string>());
  const change = useAction(
    () => {
      const body = { amount: Number(amount), note: note.trim() };
      const text = JSON.stringify(body);
      const key = keys.get(text) ?? newKey();
      keys.set(text, key);
      return post<{ balance: number }>(`/admin/players/${player.id}/coins`, body, key);
    },
    {
      inline: true,
      done: (result) => `Balance is now ${number(result.balance)}`,
      after: onClose,
    },
  );

  const submit = () => {
    const value = Number(amount);
    if (!Number.isInteger(value) || value === 0 || Math.abs(value) > 100_000) {
      setProblem('Enter a whole number from -100,000 to 100,000, not zero.');
    } else if (player.coin_balance + value < 0) {
      setProblem(`${player.display_name} has only ${number(player.coin_balance)} free coins.`);
    } else if (note.trim().length < 3) {
      setProblem('Write a note of at least 3 letters.');
    } else {
      setProblem('');
      change.mutate();
    }
  };

  return (
    <Dialog
      title="Add or remove free coins"
      text={`${player.display_name} has ${number(player.coin_balance)} free coins. Use a minus sign to remove.${
        me.role === 'moderator' ? ' Moderators have a daily limit.' : ''
      }`}
      action="Save change"
      busy={change.isPending}
      problem={problem || (change.error ? errorText(change.error) : '')}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Amount">
        <Input
          type="number"
          step={1}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </Field>
      <Field label="Note">
        <Input
          maxLength={200}
          placeholder="Why are you changing it?"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </Dialog>
  );
}

function DeactivateDialog({ player, onClose }: { player: PlayerDetail; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const stop = useAction(
    () => patch(`/admin/players/${player.id}`, { is_active: false, reason: reason.trim() }),
    { inline: true, done: 'Player deactivated', after: onClose },
  );
  return (
    <Dialog
      title="Deactivate this player?"
      text={`${player.display_name} is signed out and cannot sign in. A seat in a waiting room is refunded.`}
      action="Deactivate player"
      danger
      busy={stop.isPending}
      problem={stop.error ? errorText(stop.error) : ''}
      onSubmit={() => stop.mutate()}
      onClose={onClose}
    >
      <Field label="Reason, for the activity log">
        <Input maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} />
      </Field>
    </Dialog>
  );
}

function Details({ player, onClose }: { player: PlayerDetail; onClose: () => void }) {
  const me = useMe();
  const [dialog, setDialog] = useState<'' | 'coins' | 'deactivate'>('');
  const reactivate = useAction(() => patch(`/admin/players/${player.id}`, { is_active: true }), {
    done: 'Player reactivated',
  });
  const admin = isAdmin(me);
  const mayAdjust = can(me, 'adjust_coins');

  return (
    <>
      <div className="on-primary bg-strong text-on-primary">
        <div className="flex items-start gap-3 px-6 py-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-heading font-bold break-words">{player.display_name}</h2>
            <div>{admin ? (player.phone ?? 'No phone number') : 'Phone hidden for moderators'}</div>
            {player.email && <div className="break-all">{player.email}</div>}
            <div className="text-small">
              Joined {date(player.joined_at)}, {player.is_active ? 'active' : 'deactivated'}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close player"
            onClick={onClose}
            className="glow flex size-11 flex-none items-center justify-center rounded-chip border-0 bg-transparent"
          >
            <X aria-hidden className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        <div className="relative flex items-baseline gap-2 border-t-3 border-dashed border-on-primary px-6 py-4">
          <Notches />
          <span className="text-big font-bold text-accent">{number(player.coin_balance)}</span>
          <span className="font-bold">free coins</span>
        </div>
      </div>

      <div className="flex flex-col gap-5 px-6 pt-5 pb-8">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Games" value={number(player.games_played)} />
          <Stat label="Won" value={number(player.wins)} />
          <Stat label="Lost" value={number(player.losses)} />
          <Stat label="Play time" value={playTime(player.play_seconds)} />
          <Stat label="Spent" value={number(player.coins_spent)} />
          <Stat
            label="Last active"
            value={<span className="text-body">{ago(player.last_active_at)}</span>}
          />
        </div>

        {(mayAdjust || admin) && (
          <div className="grid auto-cols-fr grid-flow-col gap-2">
            {mayAdjust && (
              <Button size="lg" onClick={() => setDialog('coins')}>
                Add or remove coins
              </Button>
            )}
            {admin &&
              (player.is_active ? (
                <Button variant="danger" size="lg" onClick={() => setDialog('deactivate')}>
                  Deactivate
                </Button>
              ) : (
                <Button
                  variant="good"
                  size="lg"
                  disabled={reactivate.isPending}
                  onClick={() => reactivate.mutate()}
                >
                  Reactivate
                </Button>
              ))}
          </div>
        )}

        <section aria-label="Recent games">
          <h3 className="mb-1 text-strong font-bold">Recent games</h3>
          {player.recent_games.length === 0 && <p className="text-muted">No games yet.</p>}
          <ul>
            {player.recent_games.map((game) => (
              <li
                key={game.room_id}
                className="flex items-center gap-3 border-t border-line py-2.5"
              >
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-bold">
                    {game.is_private ? 'Private room' : `${game.size}-player room`}, rank{' '}
                    {game.rank}
                  </span>
                  <span className="block text-small text-muted">
                    {game.finished_at ? `${dateTime(game.finished_at)}, ` : ''}
                    {game.score} points, {game.correct_count} right
                  </span>
                </span>
                <Chip tone={game.is_winner ? 'good' : 'quiet'}>
                  {game.is_winner ? 'Won' : 'Not placed'}
                </Chip>
              </li>
            ))}
          </ul>
        </section>

        {player.coin_entries && (
          <section aria-label="Coin history">
            <h3 className="mb-1 text-strong font-bold">Coin history</h3>
            <ul>
              {player.coin_entries.map((entry) => (
                <li
                  key={entry.sequence}
                  className="flex justify-between gap-3 border-t border-line py-2"
                >
                  <span className="min-w-0 break-words">{entryText(entry)}</span>
                  <span className="font-bold">{signed(entry.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {dialog === 'coins' && <CoinsDialog player={player} onClose={() => setDialog('')} />}
      {dialog === 'deactivate' && (
        <DeactivateDialog player={player} onClose={() => setDialog('')} />
      )}
    </>
  );
}

export function PlayerDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const player = useQuery({
    queryKey: ['player', id],
    queryFn: () => get<PlayerDetail>(`/admin/players/${id}`),
  });
  return (
    <Drawer label="Player" onClose={onClose}>
      {player.data ? (
        <Details player={player.data} onClose={onClose} />
      ) : (
        <div className="flex flex-col gap-3 p-6">
          <Button variant="secondary" className="self-end" onClick={onClose}>
            Close
          </Button>
          <Loaded query={player}>{() => null}</Loaded>
        </div>
      )}
    </Drawer>
  );
}
