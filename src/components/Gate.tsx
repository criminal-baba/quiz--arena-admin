import type { ReactNode } from 'react';

const NOTCH =
  'absolute -top-3.5 size-6 rounded-full bg-[color-mix(in_srgb,var(--color-primary-light),var(--color-primary-dark))]';

export function Gate({
  title,
  foot,
  onSubmit,
  children,
}: {
  title: string;
  foot: ReactNode;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <main className="on-primary bg-side flex min-h-dvh items-center justify-center p-6">
      <div className="pop w-full max-w-100 overflow-hidden rounded-ticket bg-surface text-ink [&_:focus-visible]:outline-ink">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="flex flex-col gap-4 px-8 pt-8 pb-6"
        >
          <h1 className="text-title font-bold">{title}</h1>
          {children}
        </form>
        <div className="relative border-t-3 border-dashed border-perforation bg-tint px-8 py-4 text-small text-muted">
          <span aria-hidden className={`${NOTCH} -left-3`} />
          <span aria-hidden className={`${NOTCH} -right-3`} />
          {foot}
        </div>
      </div>
    </main>
  );
}
