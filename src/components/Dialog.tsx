import { X } from 'lucide-react';
import { useLayoutEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { Button } from './ui';
import { Problem } from './fields';

function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const before = document.activeElement as HTMLElement | null;
    if (typeof element.showModal === 'function') {
      element.showModal();
    } else {
      element.setAttribute('open', '');
    }
    return () => {
      element.close?.();
      before?.focus?.();
    };
  }, []);
  return ref;
}

function closeOnEscape(close: () => void) {
  return (event: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };
}

export function Dialog({
  title,
  text,
  action,
  danger = false,
  busy = false,
  problem = '',
  wide = false,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  text?: string;
  action?: string;
  danger?: boolean;
  busy?: boolean;
  problem?: string;
  wide?: boolean;
  onSubmit?: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const ref = useModal();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit?.();
  };
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onKeyDown={closeOnEscape(onClose)}
      onCancel={(event) => event.preventDefault()}
      className={`pop m-auto max-h-[calc(100dvh-2.5rem)] w-[calc(100%-2.5rem)] overflow-y-auto rounded-ticket border-0 bg-surface p-0 text-ink ${
        wide ? 'max-w-3xl' : 'max-w-md'
      }`}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-3 p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-heading font-bold">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="wash -mt-1 -mr-2 flex size-11 flex-none items-center justify-center rounded-chip border-0 bg-transparent"
          >
            <X aria-hidden className="size-5" strokeWidth={2.5} />
          </button>
        </div>
        {text && <p className="text-muted">{text}</p>}
        {children}
        <Problem text={problem} />
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={onClose}>
            {action ? 'Not now' : 'Close'}
          </Button>
          {action && (
            <Button type="submit" size="lg" variant={danger ? 'danger' : 'primary'} disabled={busy}>
              {action}
            </Button>
          )}
        </div>
      </form>
    </dialog>
  );
}

export function Drawer({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useModal();
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onKeyDown={closeOnEscape(onClose)}
      onCancel={(event) => event.preventDefault()}
      onMouseDown={(event) => {
        if (event.target === ref.current) {
          const box = ref.current.getBoundingClientRect();
          if (event.clientX < box.left) {
            onClose();
          }
        }
      }}
      className="slide-in mt-0 mr-0 mb-0 ml-auto h-dvh max-h-dvh w-full max-w-md overflow-x-hidden overflow-y-auto border-0 bg-surface p-0 text-ink"
    >
      {children}
    </dialog>
  );
}
