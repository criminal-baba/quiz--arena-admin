import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { get, patch, post, remove } from '../api/client';
import { errorText } from '../api/errorText';
import type { Announcement, Page } from '../api/types';
import { useMe } from '../app/session';
import { useAction } from '../app/useAction';
import { Dialog } from '../components/Dialog';
import { Field, Input, Problem, Textarea } from '../components/fields';
import { Loaded } from '../components/States';
import { Button, Chip, Notches, PageHeader, Segmented, Switch, type Tone } from '../components/ui';
import { useMaintenanceSwitch } from '../components/useMaintenanceSwitch';
import { dateTime, toLocalInput } from '../lib/format';
import { isSuper } from '../lib/roles';

const STATES: Record<Announcement['state'], { name: string; tone: Tone }> = {
  active: { name: 'Live', tone: 'good' },
  upcoming: { name: 'Upcoming', tone: 'strong' },
  ended: { name: 'Ended', tone: 'quiet' },
};

const WEEK = 7 * 24 * 60 * 60 * 1000;

type Draft = {
  title_en: string;
  title_bn: string;
  body_en: string;
  body_bn: string;
  starts: string;
  ends: string;
};

function newDraft(item?: Announcement): Draft {
  return {
    title_en: item?.title_en ?? '',
    title_bn: item?.title_bn ?? '',
    body_en: item?.body_en ?? '',
    body_bn: item?.body_bn ?? '',
    starts: item ? toLocalInput(new Date(item.starts_at)) : '',
    ends: toLocalInput(item ? new Date(item.ends_at) : new Date(Date.now() + WEEK)),
  };
}

function Composer({
  id,
  draft,
  onChange,
  onClose,
}: {
  id: string;
  draft: Draft;
  onChange: (draft: Draft) => void;
  onClose: () => void;
}) {
  const [problem, setProblem] = useState('');
  const set = (name: keyof Draft) => (event: { target: { value: string } }) =>
    onChange({ ...draft, [name]: event.target.value });

  const save = useAction(
    () => {
      const { starts, ends, ...text } = draft;
      const body = {
        ...text,
        starts_at: starts ? new Date(starts).toISOString() : null,
        ends_at: new Date(ends).toISOString(),
      };
      return id ? patch(`/admin/announcements/${id}`, body) : post('/admin/announcements', body);
    },
    { inline: true, done: id ? 'Announcement saved' : 'Announcement published', after: onClose },
  );

  const submit = () => {
    const { title_en, title_bn, body_en, body_bn } = draft;
    if (![title_en, title_bn, body_en, body_bn].every((value) => value.trim())) {
      setProblem('Fill in the title and text in both languages.');
    } else if (!draft.ends) {
      setProblem('Choose when it ends.');
    } else {
      setProblem('');
      save.mutate();
    }
  };

  return (
    <form
      noValidate
      aria-label={id ? 'Edit announcement' : 'New announcement'}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="enter flex flex-col gap-3 rounded-panel border-2 border-primary p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title in English">
          <Input maxLength={120} value={draft.title_en} onChange={set('title_en')} />
        </Field>
        <Field label="Title in Bangla">
          <Input lang="bn" maxLength={120} value={draft.title_bn} onChange={set('title_bn')} />
        </Field>
        <Field label="Text in English">
          <Textarea maxLength={1000} value={draft.body_en} onChange={set('body_en')} />
        </Field>
        <Field label="Text in Bangla">
          <Textarea lang="bn" maxLength={1000} value={draft.body_bn} onChange={set('body_bn')} />
        </Field>
        <Field label="Starts" hint="Leave empty to start now.">
          <Input type="datetime-local" value={draft.starts} onChange={set('starts')} />
        </Field>
        <Field label="Ends">
          <Input type="datetime-local" value={draft.ends} onChange={set('ends')} />
        </Field>
      </div>
      <Problem text={problem || (save.error ? errorText(save.error) : '')} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Discard
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {id ? 'Save changes' : 'Publish'}
        </Button>
      </div>
    </form>
  );
}

function RemoveDialog({ item, onClose }: { item: Announcement; onClose: () => void }) {
  const drop = useAction(() => remove(`/admin/announcements/${item.id}`), {
    inline: true,
    done: 'Announcement removed',
    after: onClose,
  });
  return (
    <Dialog
      title="Remove this announcement?"
      text={`“${item.title_en}” is deleted. This cannot be undone.`}
      action="Remove"
      danger
      busy={drop.isPending}
      problem={drop.error ? errorText(drop.error) : ''}
      onSubmit={() => drop.mutate()}
      onClose={onClose}
    />
  );
}

function Preview({
  draft,
}: {
  draft: Pick<Draft, 'title_en' | 'title_bn' | 'body_en' | 'body_bn'>;
}) {
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const title = draft[`title_${language}`];
  const body = draft[`body_${language}`];
  return (
    <section aria-label="Phone preview" className="flex w-full flex-col gap-3 xl:w-80 xl:flex-none">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 className="text-section font-bold">Phone preview</h2>
        <Segmented<'en' | 'bn'>
          label="Preview language"
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা' },
          ]}
        />
      </div>
      <div className="mx-auto flex w-full max-w-80 flex-col gap-3 rounded-device border-2 border-line px-4 pt-5 pb-8">
        <div className="text-section font-bold">Quiz Arena</div>
        <div lang={language} className="bg-strong overflow-hidden rounded-panel text-on-primary">
          <div className="px-5 py-4 text-strong font-bold break-words">{title || 'Your title'}</div>
          <div className="relative border-t-3 border-dashed border-on-primary px-5 py-3 break-words whitespace-pre-line">
            <Notches size="sm" />
            {body || 'Your text appears here.'}
          </div>
        </div>
        <div aria-hidden className="h-14 rounded-control bg-tint" />
        <div aria-hidden className="h-14 rounded-control bg-tint" />
      </div>
      <p className="text-small text-muted">Players see this on the rooms screen.</p>
    </section>
  );
}

export function News() {
  const superAdmin = isSuper(useMe());
  const maintenance = useMaintenanceSwitch(true);
  const [editing, setEditing] = useState<{ id: string; draft: Draft } | null>(null);
  const [removing, setRemoving] = useState<Announcement | null>(null);
  const announcements = useQuery({
    queryKey: ['announcements'],
    queryFn: () => get<Page<Announcement>>('/admin/announcements?limit=50'),
  });
  const live = announcements.data?.items.find((item) => item.state === 'active');
  const shown = editing?.draft ?? live ?? newDraft();

  return (
    <>
      <PageHeader title="News and pause">
        <Button onClick={() => setEditing({ id: '', draft: newDraft() })}>
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          New announcement
        </Button>
      </PageHeader>
      <div className="flex flex-col items-start gap-6 xl:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <section className="flex flex-wrap items-center gap-4 rounded-panel bg-tint p-5">
            <div className="min-w-0 flex-1 basis-56">
              <h2 className="text-section font-bold">
                New games: {maintenance.on ? 'Paused' : 'Open'}
              </h2>
              <p className="text-muted">
                {maintenance.on ? 'No new games. Running games finish.' : 'Players can join rooms.'}
                {!superAdmin && ' Only the super admin can change this.'}
              </p>
            </div>
            {superAdmin && (
              <Switch
                large
                label="Pause new games"
                checked={maintenance.on}
                disabled={!maintenance.ready}
                onChange={maintenance.toggle}
              />
            )}
          </section>

          {editing && (
            <Composer
              key={editing.id}
              id={editing.id}
              draft={editing.draft}
              onChange={(draft) => setEditing({ id: editing.id, draft })}
              onClose={() => setEditing(null)}
            />
          )}

          <Loaded query={announcements}>
            {(page) => (
              <ul className="rounded-panel border-2 border-line">
                {page.items.map((item) => (
                  <li
                    key={item.id}
                    className="grid items-center gap-x-3 gap-y-1 border-t border-line px-5 py-3 first:border-t-0 sm:grid-cols-[6rem_1fr_auto]"
                  >
                    <span>
                      <Chip tone={STATES[item.state].tone}>{STATES[item.state].name}</Chip>
                    </span>
                    <span className="min-w-0 break-words">
                      <span className="block font-bold">{item.title_en}</span>
                      <span lang="bn" className="block text-small text-muted">
                        {item.title_bn}
                      </span>
                      <span className="block text-small text-muted">
                        {dateTime(item.starts_at)} to {dateTime(item.ends_at)}
                      </span>
                    </span>
                    <span className="flex justify-end">
                      <Button
                        variant="link"
                        onClick={() => setEditing({ id: item.id, draft: newDraft(item) })}
                      >
                        Edit
                      </Button>
                      <Button variant="linkDanger" onClick={() => setRemoving(item)}>
                        Remove
                      </Button>
                    </span>
                  </li>
                ))}
                {page.items.length === 0 && (
                  <li className="p-8 text-center text-muted">No announcements yet.</li>
                )}
              </ul>
            )}
          </Loaded>
        </div>
        <Preview draft={shown} />
      </div>
      {removing && <RemoveDialog item={removing} onClose={() => setRemoving(null)} />}
      {maintenance.dialog}
    </>
  );
}
