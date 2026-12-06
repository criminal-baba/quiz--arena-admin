import { Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Question } from '../../api/types';
import { useDuplicates, useWaiting } from '../../app/data';
import { useMe } from '../../app/session';
import { Button, PageHeader, Segmented } from '../../components/ui';
import { number } from '../../lib/format';
import { isAdmin } from '../../lib/roles';
import { AllQuestions } from './AllQuestions';
import { Categories } from './Categories';
import { Duplicates } from './Duplicates';
import { ImportDialog } from './ImportDialog';
import { QuestionForm } from './QuestionForm';
import { StockTab } from './StockTab';
import { Waiting } from './Waiting';

type Tab = 'waiting' | 'duplicates' | 'all' | 'stock' | 'categories';

const ADMIN_TABS: Tab[] = ['duplicates', 'categories'];

export function Questions() {
  const admin = isAdmin(useMe());
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Question | null>(null);
  const [importing, setImporting] = useState(false);
  const waiting = useWaiting();
  const duplicates = useDuplicates(admin);
  const adding = params.get('add') === '1';

  const counted = (name: string, total: number | undefined) =>
    total === undefined ? name : `${name} (${number(total)})`;
  const tabs: { value: Tab; label: string }[] = [
    { value: 'waiting', label: counted('Waiting for approval', waiting.data?.total) },
    { value: 'duplicates', label: counted('Possible duplicates', duplicates.data?.total) },
    { value: 'all', label: 'All questions' },
    { value: 'stock', label: 'Stock' },
    { value: 'categories', label: 'Categories' },
  ];
  const allowed = tabs.filter((tab) => admin || !ADMIN_TABS.includes(tab.value));
  const tab = allowed.find((item) => item.value === params.get('tab'))?.value ?? 'waiting';

  const show = (next: Tab) => setParams(next === 'waiting' ? {} : { tab: next }, { replace: true });

  return (
    <>
      <PageHeader title="Questions">
        <Button variant="secondary" onClick={() => setImporting(true)}>
          <Upload aria-hidden className="size-5" strokeWidth={2.5} />
          Import CSV
        </Button>
        <Button onClick={() => setParams({ ...Object.fromEntries(params), add: '1' })}>
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          Add a question
        </Button>
      </PageHeader>
      <div className="self-start">
        <Segmented<Tab> label="Question lists" value={tab} onChange={show} options={allowed} />
      </div>
      <div key={tab} className="enter flex flex-col gap-4">
        {tab === 'waiting' && <Waiting onEdit={setEditing} />}
        {tab === 'duplicates' && <Duplicates />}
        {tab === 'all' && <AllQuestions onEdit={setEditing} />}
        {tab === 'stock' && <StockTab />}
        {tab === 'categories' && <Categories />}
      </div>
      {adding && <QuestionForm onClose={() => show(tab)} />}
      {editing && <QuestionForm question={editing} onClose={() => setEditing(null)} />}
      {importing && <ImportDialog onClose={() => setImporting(false)} />}
    </>
  );
}
