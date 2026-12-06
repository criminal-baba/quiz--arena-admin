import { useState } from 'react';
import { put } from '../api/client';
import { errorText } from '../api/errorText';
import type { Maintenance } from '../api/types';
import { useMaintenance } from '../app/data';
import { useAction } from '../app/useAction';
import { plural } from '../lib/format';
import { Dialog } from './Dialog';
import { Field, Input } from './fields';

type Change = { on: boolean; message_en: string | null; message_bn: string | null };

function PauseDialog({ current, onClose }: { current: Maintenance; onClose: () => void }) {
  const [english, setEnglish] = useState(current.message_en ?? '');
  const [bangla, setBangla] = useState(current.message_bn ?? '');
  const [problem, setProblem] = useState('');
  const pause = useAction(
    (change: Change) => put<{ cancelled_rooms: number }>('/admin/maintenance', change),
    {
      inline: true,
      done: (result) =>
        `New games paused. ${plural(result.cancelled_rooms, 'waiting room')} cancelled.`,
      after: onClose,
    },
  );

  const submit = () => {
    if (Boolean(english.trim()) !== Boolean(bangla.trim())) {
      setProblem('Write the message in both languages, or leave both empty.');
      return;
    }
    setProblem('');
    pause.mutate({
      on: true,
      message_en: english.trim() || null,
      message_bn: bangla.trim() || null,
    });
  };

  return (
    <Dialog
      title="Pause new games?"
      text={`Waiting rooms are cancelled and refunded (${plural(current.waiting_players, 'player')} waiting now). Full and running games finish.`}
      action="Pause new games"
      busy={pause.isPending}
      problem={problem || (pause.error ? errorText(pause.error) : '')}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Message in English" hint="Optional. Players see it while games are paused.">
        <Input
          maxLength={300}
          value={english}
          onChange={(event) => setEnglish(event.target.value)}
        />
      </Field>
      <Field label="Message in Bangla">
        <Input
          lang="bn"
          maxLength={300}
          value={bangla}
          onChange={(event) => setBangla(event.target.value)}
        />
      </Field>
    </Dialog>
  );
}

export function useMaintenanceSwitch(enabled: boolean) {
  const maintenance = useMaintenance(enabled);
  const [asking, setAsking] = useState(false);
  const open = useAction(() => put('/admin/maintenance', { on: false }), {
    done: 'New games are open again',
  });
  const current = maintenance.data;

  return {
    on: current?.on ?? false,
    ready: current !== undefined && !open.isPending,
    current,
    toggle: () => {
      if (current?.on) {
        open.mutate();
      } else {
        setAsking(true);
      }
    },
    dialog:
      asking && current ? <PauseDialog current={current} onClose={() => setAsking(false)} /> : null,
  };
}
