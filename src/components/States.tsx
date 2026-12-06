import type { ReactNode } from 'react';
import { errorText } from '../api/errorText';
import { Button } from './ui';
import { number } from '../lib/format';

export function Loading() {
  return (
    <div role="status" className="breathe py-8 text-center text-muted">
      Loading…
    </div>
  );
}

export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
      <p className="font-bold text-danger">{errorText(error)}</p>
      <Button variant="secondary" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="enter rounded-ticket border-3 border-dashed border-perforation px-6 py-12 text-center">
      <div className="text-heading font-bold">{title}</div>
      {children && <div className="text-muted">{children}</div>}
    </div>
  );
}

type Query<T> = {
  data: T | undefined;
  error: unknown;
  isError: boolean;
  refetch: () => unknown;
};

export function Loaded<T>({
  query,
  children,
}: {
  query: Query<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) {
    return children(query.data);
  }
  return query.isError ? <Failed error={query.error} retry={() => query.refetch()} /> : <Loading />;
}

export function Pager({
  offset,
  limit,
  total,
  onChange,
}: {
  offset: number;
  limit: number;
  total: number;
  onChange: (offset: number) => void;
}) {
  if (total <= limit && offset === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="mr-auto text-small text-muted">
        {number(Math.min(offset + 1, total))} to {number(Math.min(offset + limit, total))} of{' '}
        {number(total)}
      </span>
      <Button variant="secondary" disabled={offset === 0} onClick={() => onChange(offset - limit)}>
        Previous
      </Button>
      <Button
        variant="secondary"
        disabled={offset + limit >= total}
        onClick={() => onChange(offset + limit)}
      >
        Next
      </Button>
    </div>
  );
}
