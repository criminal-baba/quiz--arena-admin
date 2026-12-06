import { useState } from 'react';
import { postCsv } from '../../api/client';
import { errorText } from '../../api/errorText';
import type { ImportReport } from '../../api/types';
import { useMe } from '../../app/session';
import { useAction } from '../../app/useAction';
import { Dialog } from '../../components/Dialog';
import { plural } from '../../lib/format';
import { isAdmin } from '../../lib/roles';

const COLUMNS = [
  'category',
  'subcategory',
  'difficulty',
  'type',
  'expires_on',
  'pick',
  'text_en',
  'text_bn',
  ...['en', 'bn'].flatMap((language) => ['a', 'b', 'c', 'd'].map((l) => `option_${l}_${language}`)),
  'correct',
];

const TEMPLATE = `data:text/csv;charset=utf-8,${encodeURIComponent(`${COLUMNS.join(',')}\n`)}`;

export function ImportDialog({ onClose }: { onClose: () => void }) {
  const admin = isAdmin(useMe());
  const [file, setFile] = useState<File | null>(null);
  const check = useAction(
    (chosen: File) => postCsv<ImportReport>('/admin/questions/import?dry_run=true', chosen),
    { inline: true },
  );
  const load = useAction(
    (chosen: File) => postCsv<ImportReport>('/admin/questions/import', chosen),
    {
      inline: true,
      done: (report) =>
        `Imported ${plural(report.imported, 'question')}${admin ? '' : ' for approval'}`,
    },
  );
  const report = load.data ?? check.data;
  const failure = load.error ?? check.error;
  const ready = !load.data && file && check.data && check.data.imported > 0;

  return (
    <Dialog
      wide
      title="Import questions from CSV"
      text="Up to 1,000 rows and 1 MB, saved as UTF-8. The file is checked first; nothing is added until you confirm."
      action={ready ? `Import ${plural(check.data.imported, 'question')}` : undefined}
      busy={load.isPending}
      problem={failure ? errorText(failure) : ''}
      onSubmit={() => {
        if (ready) {
          load.mutate(file);
        }
      }}
      onClose={onClose}
    >
      <label className="flex flex-col gap-1 font-bold">
        CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const chosen = event.target.files?.[0] ?? null;
            setFile(chosen);
            check.reset();
            load.reset();
            if (chosen) {
              check.mutate(chosen);
            }
          }}
          className="rounded-control border-3 border-dashed border-perforation p-3 font-medium"
        />
      </label>
      <a
        href={TEMPLATE}
        download="questions-template.csv"
        className="self-start font-bold text-primary underline underline-offset-4"
      >
        Get an empty template
      </a>
      <p className="text-small text-muted">
        Difficulty is easy, medium or hard. Type is normal, current or important. Correct is A, B, C
        or D. The category and subcategory must already exist.
      </p>
      {check.isPending && <p role="status">Checking the file…</p>}
      {report && (
        <div role="status" className="rounded-control bg-tint p-4">
          <p className="font-bold">
            {load.data ? 'Imported' : 'Ready to import'}: {report.imported} of {report.total_rows}{' '}
            rows
          </p>
          <p className="text-muted">
            {plural(report.errors.length, 'row')} refused,{' '}
            {plural(report.possible_duplicates, 'possible duplicate')}
          </p>
          {report.errors.length > 0 && (
            <ul className="mt-2 max-h-48 overflow-y-auto text-small">
              {report.errors.map((item) => (
                <li key={item.row} className="border-t border-line py-1">
                  Line {item.row}: {item.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Dialog>
  );
}
