import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get, query } from '../api/client';
import type { Activity, Page } from '../api/types';
import { useStaff } from '../app/data';
import { useMe } from '../app/session';
import { controlClass } from '../components/controlClass';
import { Loaded, Pager } from '../components/States';
import { Avatar, PageHeader } from '../components/ui';
import { describeActivity } from '../lib/activity';
import { dateTime, initials } from '../lib/format';
import { isAdmin, roleName } from '../lib/roles';

const LIMIT = 30;

export function ActivityLog() {
  const admin = isAdmin(useMe());
  const staff = useStaff(admin);
  const [person, setPerson] = useState('');
  const [offset, setOffset] = useState(0);
  const path = query('/admin/audit', { actor_id: person, limit: LIMIT, offset });
  const log = useQuery({
    queryKey: ['activity', path],
    queryFn: () => get<Page<Activity>>(path),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader title="Activity">
        {admin && (
          <select
            aria-label="Person"
            value={person}
            onChange={(event) => {
              setPerson(event.target.value);
              setOffset(0);
            }}
            className={`${controlClass} w-56`}
          >
            <option value="">Everyone</option>
            {staff.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.display_name || item.username}
              </option>
            ))}
          </select>
        )}
      </PageHeader>
      {!admin && <p className="text-muted">You see your own actions.</p>}
      <Loaded query={log}>
        {(page) => (
          <>
            <ul className="rounded-panel border-2 border-line">
              {page.items.map((entry) => {
                const name = entry.actor_name || 'System';
                return (
                  <li
                    key={entry.id}
                    className="grid grid-cols-[2.25rem_1fr] items-center gap-x-4 gap-y-1 border-t border-line px-5 py-3 first:border-t-0 md:grid-cols-[2.25rem_10rem_1fr_9rem]"
                  >
                    <Avatar text={initials(name)} />
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate font-bold">{name}</span>
                      <span className="block text-small text-muted">
                        {roleName(entry.actor_role)}
                      </span>
                    </span>
                    <span className="col-start-2 min-w-0 break-words md:col-start-auto">
                      {describeActivity(entry)}
                    </span>
                    <span className="col-start-2 text-small text-muted md:col-start-auto md:text-right">
                      {dateTime(entry.created_at)}
                    </span>
                  </li>
                );
              })}
              {page.items.length === 0 && (
                <li className="p-8 text-center text-muted">Nothing has happened yet.</li>
              )}
            </ul>
            <Pager offset={offset} limit={LIMIT} total={page.total} onChange={setOffset} />
          </>
        )}
      </Loaded>
    </>
  );
}
