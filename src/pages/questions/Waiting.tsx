import { post } from '../../api/client';
import type { Question } from '../../api/types';
import { useWaiting } from '../../app/data';
import { useMe } from '../../app/session';
import { useAction } from '../../app/useAction';
import { Empty, Loaded } from '../../components/States';
import { Button, Chip } from '../../components/ui';
import { date, number } from '../../lib/format';
import { isAdmin } from '../../lib/roles';
import { Choices } from './Choices';
import { DIFFICULTY_NAMES, KIND_NAMES, useQuestionLabels } from './useQuestionLabels';

type Props = { question: Question; onEdit: () => void };

function Card({ question, onEdit }: Props) {
  const me = useMe();
  const { place, person } = useQuestionLabels();
  const admin = isAdmin(me);
  const change = question.proposed_changes;
  const shown = { ...question, ...change };
  const mine = (change ? question.proposed_by : question.created_by) === me.id;

  const decide = useAction(
    (verdict: 'approve' | 'reject') => post(`/admin/questions/${question.id}/${verdict}`),
    { done: (_, verdict) => (verdict === 'approve' ? 'Question approved' : 'Question rejected') },
  );

  return (
    <article className="enter flex min-w-0 flex-col gap-3 rounded-panel border-2 border-line p-5">
      <div className="flex flex-wrap gap-1.5">
        <Chip>{place(shown.subcategory_id)}</Chip>
        <Chip>{DIFFICULTY_NAMES[shown.difficulty]}</Chip>
        <Chip tone={shown.kind === 'normal' ? 'quiet' : 'strong'}>
          {KIND_NAMES[shown.kind]}
          {shown.expires_on ? `, until ${date(shown.expires_on)}` : ''}
        </Chip>
        {change && <Chip tone="warn">Suggested change</Chip>}
      </div>
      <div>
        <h2 className="text-strong font-bold break-words">{shown.text_en}</h2>
        <p lang="bn" className="text-muted break-words">
          {shown.text_bn}
        </p>
      </div>
      {change?.text_en && change.text_en !== question.text_en && (
        <p className="text-small text-muted">Now: {question.text_en}</p>
      )}
      <Choices question={shown} />
      <div className="mt-auto flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-small text-muted">
          {change ? 'Changed' : 'Added'} by{' '}
          {person(change ? question.proposed_by : question.created_by)}
        </span>
        {(admin || mine) && (
          <Button variant="link" onClick={onEdit}>
            Edit
          </Button>
        )}
        {admin && (
          <>
            <Button
              variant="danger"
              disabled={decide.isPending}
              onClick={() => decide.mutate('reject')}
            >
              Reject
            </Button>
            <Button disabled={decide.isPending} onClick={() => decide.mutate('approve')}>
              Approve
            </Button>
          </>
        )}
      </div>
    </article>
  );
}

export function Waiting({ onEdit }: { onEdit: (question: Question) => void }) {
  const waiting = useWaiting();
  return (
    <Loaded query={waiting}>
      {(page) =>
        page.items.length === 0 ? (
          <Empty title="All checked">New questions from moderators show up here.</Empty>
        ) : (
          <>
            {page.total > page.items.length && (
              <p className="text-muted">
                Showing {number(page.items.length)} of {number(page.total)}. More appear as you
                decide.
              </p>
            )}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(23rem,100%),1fr))] gap-4">
              {page.items.map((question) => (
                <Card key={question.id} question={question} onEdit={() => onEdit(question)} />
              ))}
            </div>
          </>
        )
      }
    </Loaded>
  );
}
