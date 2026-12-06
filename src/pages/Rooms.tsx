import { useState } from 'react';
import { newKey, post } from '../api/client';
import { errorText } from '../api/errorText';
import type { LiveRoom } from '../api/types';
import { useLiveRooms, useNotices } from '../app/data';
import { useAction } from '../app/useAction';
import { Dialog } from '../components/Dialog';
import { Empty, Loaded } from '../components/States';
import { Bar, Button, Chip, Notches, PageHeader, type Tone } from '../components/ui';
import { plural } from '../lib/format';
import { QUESTIONS_PER_GAME, roomStatus, roomTitle } from '../lib/rooms';

const TONES: Record<LiveRoom['status'], Tone> = { running: 'strong', ready: 'warn', open: 'quiet' };

function Track({ position }: { position: number }) {
  return (
    <div aria-hidden className="grid grid-cols-15 gap-0.75">
      {Array.from({ length: QUESTIONS_PER_GAME }, (_, index) => (
        <span
          key={index}
          className={`h-2.5 rounded-track transition-colors duration-300 ${
            index + 1 < position
              ? 'bg-primary'
              : index + 1 === position
                ? 'bg-accent'
                : 'bg-tint-strong'
          }`}
        />
      ))}
    </div>
  );
}

function Room({
  room,
  paused,
  onCancel,
}: {
  room: LiveRoom;
  paused: boolean;
  onCancel: () => void;
}) {
  const fill = useAction(
    () => post<{ bots_added: number }>(`/admin/simulator/rooms/${room.id}/fill`, {}),
    { done: (result) => `Added ${plural(result.bots_added, 'test bot')}` },
  );
  return (
    <article
      aria-label={roomTitle(room)}
      className="lift pop bg-card flex flex-col overflow-hidden rounded-panel"
    >
      <div className="flex flex-col items-start gap-3 p-5">
        <Chip tone={TONES[room.status]}>{roomStatus(room)}</Chip>
        <h2 className="text-section font-bold">{roomTitle(room)}</h2>
        <div className="text-title font-bold">
          {room.seats_taken} of {room.size} seats
        </div>
        <div className="self-stretch">
          {room.status === 'running' ? (
            <Track position={room.question_position ?? 0} />
          ) : (
            <Bar share={room.seats_taken / room.size} height="h-2.5" />
          )}
        </div>
      </div>
      <div className="relative mt-auto flex flex-col gap-2 border-t-3 border-dashed border-perforation px-5 py-3">
        <Notches size="sm" />
        <div className="text-small text-muted">
          {plural(room.real_players, 'player')}, {plural(room.bots, 'bot')},{' '}
          {plural(room.winner_places, 'winning place')}
        </div>
        <div className="flex justify-end gap-2">
          {room.status === 'open' && !paused && (
            <Button variant="plain" disabled={fill.isPending} onClick={() => fill.mutate()}>
              Fill with bots
            </Button>
          )}
          <Button variant="plainDanger" onClick={onCancel}>
            Cancel room
          </Button>
        </div>
      </div>
    </article>
  );
}

function CancelDialog({ room, onClose }: { room: LiveRoom; onClose: () => void }) {
  const [key] = useState(newKey);
  const cancel = useAction(() => post(`/admin/rooms/${room.id}/cancel`, undefined, key), {
    inline: true,
    done: 'Room cancelled. Free coins returned.',
    after: onClose,
  });
  return (
    <Dialog
      title="Cancel this room?"
      text={`The ${roomTitle(room).toLowerCase()} closes and every player gets their free coins back.`}
      action="Cancel room"
      danger
      busy={cancel.isPending}
      problem={cancel.error ? errorText(cancel.error) : ''}
      onSubmit={() => cancel.mutate()}
      onClose={onClose}
    />
  );
}

export function Rooms() {
  const rooms = useLiveRooms(true);
  const paused = useNotices().data?.maintenance.on ?? false;
  const [cancelling, setCancelling] = useState<LiveRoom | null>(null);
  const live = rooms.data ?? [];
  const running = live.filter((room) => room.status === 'running').length;

  return (
    <>
      <PageHeader title="Rooms">
        <span className="text-muted">
          {running} playing, {live.length - running} waiting
        </span>
      </PageHeader>
      <p className="text-muted">Cancelling a room gives everyone their free coins back.</p>
      <Loaded query={rooms}>
        {(items) =>
          items.length === 0 ? (
            <Empty title="No rooms are open">Rooms appear here when players can join them.</Empty>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4">
              {items.map((room) => (
                <Room
                  key={room.id}
                  room={room}
                  paused={paused}
                  onCancel={() => setCancelling(room)}
                />
              ))}
            </div>
          )
        }
      </Loaded>
      {cancelling && <CancelDialog room={cancelling} onClose={() => setCancelling(null)} />}
    </>
  );
}
