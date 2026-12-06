import { useState } from 'react';
import { patch, post } from '../../api/client';
import { errorText } from '../../api/errorText';
import type { Question, QuestionFields } from '../../api/types';
import { useCategories } from '../../app/data';
import { useMe } from '../../app/session';
import { useAction } from '../../app/useAction';
import { Dialog } from '../../components/Dialog';
import { Field, Input, Select, Textarea } from '../../components/fields';
import { isAdmin } from '../../lib/roles';
import { DIFFICULTY_NAMES, KIND_NAMES, LETTERS } from './useQuestionLabels';

const BLANK: QuestionFields = {
  subcategory_id: '',
  difficulty: 'easy',
  kind: 'normal',
  expires_on: null,
  admin_pick: false,
  text_en: '',
  text_bn: '',
  options_en: ['', '', '', ''],
  options_bn: ['', '', '', ''],
  correct_index: 0,
};

const FIELDS = Object.keys(BLANK) as (keyof QuestionFields)[];

function fieldsOf(question: Question): QuestionFields {
  return Object.fromEntries(FIELDS.map((name) => [name, question[name]])) as QuestionFields;
}

function check(form: QuestionFields) {
  if (!form.subcategory_id) {
    return 'Choose a category and a subcategory.';
  }
  if (form.text_en.trim().length < 3 || form.text_bn.trim().length < 3) {
    return 'Write the question in both languages.';
  }
  for (const options of [form.options_en, form.options_bn]) {
    const filled = options.map((option) => option.trim().toLowerCase());
    if (filled.some((option) => !option)) {
      return 'Fill in all four options in both languages.';
    }
    if (new Set(filled).size !== 4) {
      return 'The four options must be different.';
    }
  }
  if (form.kind === 'current' && !form.expires_on) {
    return 'Current news needs a last day.';
  }
  return '';
}

export function QuestionForm({ question, onClose }: { question?: Question; onClose: () => void }) {
  const me = useMe();
  const admin = isAdmin(me);
  const categories = useCategories().data ?? [];
  const [start] = useState(() => {
    if (!question) {
      return BLANK;
    }
    const mine = question.proposed_by === me.id;
    return { ...fieldsOf(question), ...(mine ? question.proposed_changes : null) };
  });
  const [form, setForm] = useState<QuestionFields>(start);
  const [chosen, setChosen] = useState('');
  const [problem, setProblem] = useState('');

  const parentId =
    chosen || (categories.find((item) => item.id === form.subcategory_id)?.parent_id ?? '');
  const usable = (id: string, current: string) => (item: { id: string; is_active: boolean }) =>
    item.is_active || item.id === id || item.id === current;

  const set = <K extends keyof QuestionFields>(name: K, value: QuestionFields[K]) =>
    setForm((old) => ({ ...old, [name]: value }));
  const setOption = (name: 'options_en' | 'options_bn', index: number, value: string) =>
    setForm((old) => ({
      ...old,
      [name]: old[name].map((option, at) => (at === index ? value : option)),
    }));

  const changes = () =>
    Object.fromEntries(
      FIELDS.filter((name) => JSON.stringify(form[name]) !== JSON.stringify(start[name]))
        .filter((name) => form[name] !== null)
        .map((name) => [name, form[name]]),
    );

  const save = useAction(
    () =>
      question
        ? patch<Question>(`/admin/questions/${question.id}`, changes())
        : post<Question>('/admin/questions', form),
    {
      inline: true,
      done: (saved) => {
        if (admin) {
          return 'Question saved';
        }
        return saved.status === 'pending' || saved.proposed_changes
          ? 'Sent for approval'
          : 'Question saved';
      },
      after: onClose,
    },
  );

  const submit = () => {
    const found = check(form);
    setProblem(found);
    if (found) {
      return;
    }
    if (question && Object.keys(changes()).length === 0) {
      onClose();
      return;
    }
    save.mutate();
  };

  return (
    <Dialog
      wide
      title={question ? 'Edit question' : 'Add a question'}
      text={admin ? undefined : 'An admin checks it before players see it.'}
      action={question ? 'Save changes' : 'Add question'}
      busy={save.isPending}
      problem={problem || (save.error ? errorText(save.error) : '')}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category">
          <Select
            value={parentId}
            onChange={(event) => {
              setChosen(event.target.value);
              set('subcategory_id', '');
            }}
          >
            <option value="">Choose a category</option>
            {categories
              .filter((item) => !item.parent_id)
              .filter(usable(parentId, ''))
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Subcategory">
          <Select
            value={form.subcategory_id}
            disabled={!parentId}
            onChange={(event) => {
              setChosen(parentId);
              set('subcategory_id', event.target.value);
            }}
          >
            <option value="">Choose a subcategory</option>
            {categories
              .filter((item) => item.parent_id === parentId)
              .filter(usable(start.subcategory_id, form.subcategory_id))
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Difficulty">
          <Select
            value={form.difficulty}
            onChange={(event) =>
              set('difficulty', event.target.value as QuestionFields['difficulty'])
            }
          >
            {Object.entries(DIFFICULTY_NAMES).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Type">
          <Select
            value={form.kind}
            onChange={(event) => {
              const kind = event.target.value as QuestionFields['kind'];
              setForm((old) => ({
                ...old,
                kind,
                expires_on: kind === 'current' ? old.expires_on : null,
              }));
            }}
          >
            {Object.entries(KIND_NAMES).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        {form.kind === 'current' && (
          <Field label="Last day it can be used">
            <Input
              type="date"
              value={form.expires_on ?? ''}
              onChange={(event) => set('expires_on', event.target.value || null)}
            />
          </Field>
        )}
        <Field label="Question in English">
          <Textarea
            maxLength={500}
            value={form.text_en}
            onChange={(event) => set('text_en', event.target.value)}
          />
        </Field>
        <Field label="Question in Bangla">
          <Textarea
            lang="bn"
            maxLength={500}
            value={form.text_bn}
            onChange={(event) => set('text_bn', event.target.value)}
          />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 font-bold">Options. Mark the correct one.</legend>
        {LETTERS.map((letter, index) => (
          <div
            key={letter}
            className="grid grid-cols-[3rem_1fr] items-center gap-2 sm:grid-cols-[3rem_1fr_1fr]"
          >
            <label className="flex min-h-11 items-center gap-1.5 font-bold">
              <input
                type="radio"
                name="correct"
                aria-label={`${letter} is correct`}
                checked={form.correct_index === index}
                onChange={() => set('correct_index', index)}
                className="size-5 accent-success"
              />
              {letter}
            </label>
            <Input
              aria-label={`Option ${letter} in English`}
              placeholder="English"
              maxLength={200}
              value={form.options_en[index]}
              onChange={(event) => setOption('options_en', index, event.target.value)}
            />
            <Input
              lang="bn"
              aria-label={`Option ${letter} in Bangla`}
              placeholder="বাংলা"
              maxLength={200}
              className="col-start-2 sm:col-start-auto"
              value={form.options_bn[index]}
              onChange={(event) => setOption('options_bn', index, event.target.value)}
            />
          </div>
        ))}
      </fieldset>

      {admin && (
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={form.admin_pick}
            onChange={(event) => set('admin_pick', event.target.checked)}
            className="size-5 accent-primary"
          />
          One of our own picks
        </label>
      )}
    </Dialog>
  );
}
