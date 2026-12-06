import { useState } from 'react';
import { patch } from '../../api/client';
import type { Question } from '../../api/types';
import { useCategories, useQuestions } from '../../app/data';
import { useMe } from '../../app/session';
import { useAction } from '../../app/useAction';
import { controlClass } from '../../components/controlClass';
import { Loaded, Pager } from '../../components/States';
import { Button, Chip, Table, type Tone } from '../../components/ui';
import { isAdmin } from '../../lib/roles';
import { useDebounced } from '../../lib/useDebounced';
import { DIFFICULTY_NAMES, STATUS_NAMES, useQuestionLabels } from './useQuestionLabels';

const LIMIT = 25;
const COLUMNS = 'grid-cols-[minmax(16rem,1fr)_12rem_5.5rem_6.5rem_10rem]';
const TONES: Record<Question['status'], Tone> = {
  active: 'good',
  pending: 'warn',
  retired: 'quiet',
  rejected: 'bad',
};

function Row({ question, onEdit }: { question: Question; onEdit: () => void }) {
  const admin = isAdmin(useMe());
  const { place } = useQuestionLabels();
  const next = question.status === 'active' ? 'retired' : 'active';
  const turn = useAction(() => patch(`/admin/questions/${question.id}`, { status: next }), {
    done: next === 'retired' ? 'Question retired' : 'Question back in use',
  });
  return (
    <div
      role="row"
      className={`grid items-center gap-3 border-t border-line px-5 py-2.5 ${COLUMNS}`}
    >
      <span role="cell" className="min-w-0 leading-snug break-words">
        <span className="block font-bold">{question.text_en}</span>
        <span lang="bn" className="block text-small text-muted">
          {question.text_bn}
        </span>
      </span>
      <span role="cell" className="text-small">
        {place(question.subcategory_id)}
      </span>
      <span role="cell">{DIFFICULTY_NAMES[question.difficulty]}</span>
      <span role="cell">
        <Chip tone={TONES[question.status]}>{STATUS_NAMES[question.status]}</Chip>
        {question.used_at && <span className="block text-small text-muted">Used</span>}
      </span>
      <span role="cell" className="flex justify-end gap-1">
        <Button variant="link" onClick={onEdit}>
          Edit
        </Button>
        {admin && (question.status === 'active' || question.status === 'retired') && (
          <Button
            variant={next === 'retired' ? 'linkDanger' : 'link'}
            disabled={turn.isPending}
            onClick={() => turn.mutate()}
          >
            {next === 'retired' ? 'Retire' : 'Use again'}
          </Button>
        )}
      </span>
    </div>
  );
}

export function AllQuestions({ onEdit }: { onEdit: (question: Question) => void }) {
  const categories = useCategories().data ?? [];
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [offset, setOffset] = useState(0);
  const typed = useDebounced(search.trim());
  const questions = useQuestions({
    search: typed.length >= 3 ? typed : undefined,
    category_id: category,
    status,
    difficulty,
    limit: LIMIT,
    offset,
  });

  const choose = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setOffset(0);
  };

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_10rem]">
        <input
          type="search"
          aria-label="Search questions"
          placeholder="Search the English text, 3 letters or more"
          maxLength={100}
          value={search}
          onChange={choose(setSearch)}
          className={controlClass}
        />
        <select
          aria-label="Category"
          value={category}
          onChange={choose(setCategory)}
          className={controlClass}
        >
          <option value="">All categories</option>
          {categories
            .filter((item) => !item.parent_id)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name_en}
              </option>
            ))}
        </select>
        <select
          aria-label="State"
          value={status}
          onChange={choose(setStatus)}
          className={controlClass}
        >
          <option value="">Any state</option>
          {Object.entries(STATUS_NAMES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Difficulty"
          value={difficulty}
          onChange={choose(setDifficulty)}
          className={controlClass}
        >
          <option value="">Any difficulty</option>
          {Object.entries(DIFFICULTY_NAMES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <Loaded query={questions}>
        {(page) => (
          <>
            <Table
              label="Questions"
              columns={COLUMNS}
              heads={['Question', 'Category', 'Level', 'State', '']}
              minWidth="min-w-215"
            >
              {page.items.map((question) => (
                <Row key={question.id} question={question} onEdit={() => onEdit(question)} />
              ))}
              {page.items.length === 0 && (
                <div className="border-t border-line p-8 text-center text-muted">
                  No question matches.
                </div>
              )}
            </Table>
            <Pager offset={offset} limit={LIMIT} total={page.total} onChange={setOffset} />
          </>
        )}
      </Loaded>
    </>
  );
}
