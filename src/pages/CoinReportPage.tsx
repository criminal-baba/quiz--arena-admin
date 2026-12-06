import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get } from '../api/client';
import type { CoinReport } from '../api/types';
import { Loaded } from '../components/States';
import { PageHeader, Panel, Segmented, Stat, Table } from '../components/ui';
import { date, number, plural, signed } from '../lib/format';
import { roleName } from '../lib/roles';

const DAY = 24 * 60 * 60 * 1000;
const COLUMNS = 'grid-cols-[minmax(10rem,1fr)_7rem_6rem_6rem]';

type Range = '7' | '30';

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

function allDays(report: CoinReport) {
  const found = new Map(report.days.map((day) => [day.day, day]));
  const first = Date.parse(report.since);
  const count = Math.round((Date.parse(report.until) - first) / DAY) + 1;
  return Array.from({ length: count }, (_, index) => {
    const day = isoDay(first + index * DAY);
    return { day, given: found.get(day)?.given ?? 0, spent: found.get(day)?.spent ?? 0 };
  });
}

function Chart({ report }: { report: CoinReport }) {
  const days = allDays(report);
  const most = Math.max(1, ...days.flatMap((day) => [day.given, day.spent]));
  const every = days.length > 10 ? 5 : 1;
  const height = (value: number) => `${(Math.max(value, 0) / most) * 100}%`;
  return (
    <Panel>
      <div className="flex flex-wrap gap-4 text-small font-bold">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-track bg-primary-dark" />
          Given
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-track bg-accent" />
          Spent
        </span>
        <span className="ml-auto font-medium text-muted">Highest bar: {number(most)}</span>
      </div>
      <div
        className="grid gap-1 sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      >
        {days.map((day, index) => {
          const label = `${date(day.day)}: ${number(day.given)} given, ${number(day.spent)} spent`;
          return (
            <div key={day.day} role="img" aria-label={label} title={label} className="min-w-0">
              <div className="flex h-48 items-end justify-center gap-0.5 border-b-2 border-line">
                <span
                  className="grow-up w-1/2 max-w-7 rounded-t-bar bg-primary-dark"
                  style={{ height: height(day.given) }}
                />
                <span
                  className="grow-up w-1/2 max-w-7 rounded-t-bar bg-accent"
                  style={{ height: height(day.spent) }}
                />
              </div>
              <div className="mt-2 h-5 text-center text-small whitespace-nowrap text-muted">
                {(days.length - 1 - index) % every === 0 ? date(day.day) : ''}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function Report({ report }: { report: CoinReport }) {
  const totals = report.totals;
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-panel bg-tint p-5">
          <Stat
            label="Given"
            value={number(totals.given)}
            note={`${number(totals.signup_given)} at sign-up, ${number(totals.staff_added)} by staff`}
          />
        </div>
        <div className="rounded-panel bg-tint p-5">
          <Stat
            label="Spent"
            value={number(totals.spent)}
            note={`${number(totals.entry_charged)} entry fees, ${number(totals.entry_refunded)} refunded`}
          />
        </div>
        <div className="rounded-panel bg-warning p-5 text-warning-ink">
          <div className="text-small">Held by players now</div>
          <div className="text-title font-bold">{number(report.held_by_players)}</div>
          <div className="text-small">All time</div>
        </div>
      </div>
      <Chart report={report} />
      <section aria-label="Changes by staff" className="flex flex-col gap-3">
        <h2 className="text-section font-bold">Changes by staff</h2>
        <Table
          label="Changes by staff"
          columns={COLUMNS}
          heads={['Person', 'Changes', 'Added', 'Removed']}
          minWidth="min-w-120"
        >
          {report.staff.map((row) => (
            <div
              role="row"
              key={row.staff_id ?? 'system'}
              className={`grid items-center gap-3 border-t border-line px-5 py-3 ${COLUMNS}`}
            >
              <span role="cell" className="min-w-0">
                <span className="block truncate font-bold">{row.name ?? 'System'}</span>
                <span className="block text-small text-muted">{roleName(row.role)}</span>
              </span>
              <span role="cell">{plural(row.changes, 'change')}</span>
              <span role="cell" className="font-bold text-success">
                {signed(row.added)}
              </span>
              <span role="cell" className="font-bold text-danger">
                {row.removed ? `-${number(Math.abs(row.removed))}` : '0'}
              </span>
            </div>
          ))}
          {report.staff.length === 0 && (
            <div className="border-t border-line p-8 text-center text-muted">
              No staff changes in these days.
            </div>
          )}
        </Table>
      </section>
    </>
  );
}

export function CoinReportPage() {
  const [range, setRange] = useState<Range>('7');
  const [today] = useState(() => Date.now());
  const since = isoDay(today - (Number(range) - 1) * DAY);
  const report = useQuery({
    queryKey: ['coin-report', since],
    queryFn: () => get<CoinReport>(`/admin/reports/coins?since=${since}`),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <PageHeader title="Coins">
        <Segmented<Range>
          label="Period"
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 days' },
            { value: '30', label: '30 days' },
          ]}
        />
      </PageHeader>
      <p className="text-muted">Free coins only. Days are counted in UTC.</p>
      <Loaded query={report}>{(data) => <Report report={data} />}</Loaded>
    </>
  );
}
