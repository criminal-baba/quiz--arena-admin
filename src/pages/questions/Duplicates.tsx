import { post } from '../../api/client';
import type { Duplicate, Question } from '../../api/types';
import { useDuplicates } from '../../app/data';
import { useAction } from '../../app/useAction';
import { Empty, Loaded } from '../../components/States';
import { Button, Chip } from '../../components/ui';
import { date } from '../../lib/format';
import { Choices } from './Choices';
import { STATUS_NAMES, useQuestionLabels } from './useQuestionLabels';

function Side({ label, question }: { label: string; question: Question }) {
  const { place, person } = useQuestionLabels();
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-control bg-tint p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-small text-muted">
        <span>
          {label}, added by {person(question.created_by)} on {date(question.created_at)}
        </span>
        <Chip tone="strong">{STATUS_NAMES[question.status]}</Chip>
      </div>
      <h3 className="text-strong font-bold break-words">{question.text_en}</h3>
      <div className="text-small text-muted">{place(question.subcategory_id)}</div>
      <div className="mt-auto rounded-control bg-surface p-1">
        <Choices question={question} />
      </div>
    </div>
  );
}

function Pair({ pair }: { pair: Duplicate }) {
  const decide = useAction(
    (verdict: 'dismiss' | 'confirm') => post(`/admin/questions/duplicates/${pair.id}/${verdict}`),
    {
      done: (_, verdict) =>
        verdict === 'dismiss' ? 'Both questions kept' : 'Newer question retired',
    },
  );
  return (
    <article className="enter flex flex-col gap-4 rounded-panel border-2 border-line p-5">
      <h2 className="font-bold">
        {Math.round(pair.similarity * 100)}% the same words
        {pair.same_answer ? ', same answer' : ', different answer'}
      </h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Side label="Older" question={pair.other} />
        <Side label="Newer" question={pair.question} />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="secondary"
          disabled={decide.isPending}
          onClick={() => decide.mutate('dismiss')}
        >
          Keep both
        </Button>
        <Button disabled={decide.isPending} onClick={() => decide.mutate('confirm')}>
          Retire the newer one
        </Button>
      </div>
    </article>
  );
}

export function Duplicates() {
  const duplicates = useDuplicates(true);
  return (
    <Loaded query={duplicates}>
      {(page) =>
        page.items.length === 0 ? (
          <Empty title="No duplicates">Questions that look alike are listed here.</Empty>
        ) : (
          <>
            {page.items.map((pair) => (
              <Pair key={pair.id} pair={pair} />
            ))}
          </>
        )
      }
    </Loaded>
  );
}
