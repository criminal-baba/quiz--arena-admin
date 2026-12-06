import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get, patch } from '../api/client';
import type { GameSettings, RepeatMode } from '../api/types';
import { useMe } from '../app/session';
import { useAction } from '../app/useAction';
import { Input, Problem } from '../components/fields';
import { Loaded } from '../components/States';
import { Button, PageHeader, Panel } from '../components/ui';
import { number } from '../lib/format';
import { isSuper } from '../lib/roles';

const MODES: { value: RepeatMode; title: string; text: string }[] = [
  {
    value: 'once',
    title: 'Use each question once',
    text: 'The safest choice while the bank is full.',
  },
  {
    value: 'once_per_player',
    title: 'Once for each player',
    text: 'Used questions return for people who have not seen them.',
  },
];

type NumberName =
  | 'admin_pick_slots'
  | 'private_games_per_day'
  | 'low_stock_days'
  | 'low_stock_minimum'
  | 'busy_games_per_day';

const NUMBERS: { name: NumberName; label: string; hint: string; min: number; max: number }[] = [
  {
    name: 'admin_pick_slots',
    label: 'Places kept for your own picks',
    hint: 'Out of 15 questions in a game',
    min: 0,
    max: 15,
  },
  {
    name: 'private_games_per_day',
    label: 'Private games each day',
    hint: 'More than this are refused',
    min: 0,
    max: 100_000,
  },
  {
    name: 'low_stock_days',
    label: 'Warn when stock lasts under',
    hint: 'Days, at last week’s speed',
    min: 1,
    max: 365,
  },
  {
    name: 'low_stock_minimum',
    label: 'Warn when unused questions are under',
    hint: 'In a category',
    min: 0,
    max: 100_000,
  },
  {
    name: 'busy_games_per_day',
    label: 'A busy day starts at',
    hint: 'Games each day',
    min: 1,
    max: 100_000,
  },
];

function Form({ settings }: { settings: GameSettings }) {
  const editable = isSuper(useMe());
  const [mode, setMode] = useState(settings.repeat_mode);
  const [values, setValues] = useState(
    () =>
      Object.fromEntries(NUMBERS.map(({ name }) => [name, String(settings[name])])) as Record<
        NumberName,
        string
      >,
  );
  const [problem, setProblem] = useState('');
  const save = useAction((changes: object) => patch('/admin/settings/game', changes), {
    done: 'Settings saved',
  });

  const submit = () => {
    const wrong = NUMBERS.find(({ name, min, max }) => {
      const value = Number(values[name]);
      return values[name] === '' || !Number.isInteger(value) || value < min || value > max;
    });
    if (wrong) {
      setProblem(`${wrong.label}: use ${number(wrong.min)} to ${number(wrong.max)}.`);
      return;
    }
    setProblem('');
    const changes: Record<string, unknown> = {};
    if (mode !== settings.repeat_mode) {
      changes.repeat_mode = mode;
    }
    for (const { name } of NUMBERS) {
      if (Number(values[name]) !== settings[name]) {
        changes[name] = Number(values[name]);
      }
    }
    save.mutate(changes);
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-6"
    >
      <fieldset className="border-0 p-0" disabled={!editable}>
        <legend className="mb-3 text-section font-bold">How questions repeat</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {MODES.map((item) => (
            <label
              key={item.value}
              className={`flex gap-3 rounded-panel border-2 p-5 ${
                mode === item.value ? 'border-primary bg-tint' : 'border-line'
              }`}
            >
              <input
                type="radio"
                name="repeat"
                checked={mode === item.value}
                onChange={() => setMode(item.value)}
                className="mt-0.5 size-5 flex-none accent-primary"
              />
              <span>
                <span className="block font-bold">{item.title}</span>
                <span className="block text-muted">{item.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Panel title="Limits and warnings">
        <div>
          {NUMBERS.map(({ name, label, hint, min, max }) => (
            <label
              key={name}
              className="grid items-center gap-3 border-t border-line py-3 sm:grid-cols-[1fr_9rem]"
            >
              <span>
                <span className="block font-bold">{label}</span>
                <span className="block text-small text-muted">{hint}</span>
              </span>
              <Input
                type="number"
                min={min}
                max={max}
                aria-label={label}
                disabled={!editable}
                value={values[name]}
                onChange={(event) => setValues({ ...values, [name]: event.target.value })}
              />
            </label>
          ))}
        </div>
      </Panel>
      <Problem text={problem} />
      {editable ? (
        <Button type="submit" size="lg" className="self-end" disabled={save.isPending}>
          Save settings
        </Button>
      ) : (
        <p className="text-muted">Only the super admin can change these.</p>
      )}
    </form>
  );
}

export function SettingsPage() {
  const settings = useQuery({
    queryKey: ['game-settings'],
    queryFn: () => get<GameSettings>('/admin/settings/game'),
  });
  return (
    <>
      <PageHeader title="Game settings" />
      <Loaded query={settings}>{(data) => <Form key={data.updated_at} settings={data} />}</Loaded>
    </>
  );
}
