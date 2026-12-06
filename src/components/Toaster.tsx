import { Check, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type Say } from '../app/toast';

type Toast = { id: number; text: string; tone: 'done' | 'problem' };

export function Toaster({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const next = useRef(0);

  const say = useCallback<Say>((text, tone = 'done') => {
    next.current += 1;
    setToast({ id: next.current, text, tone });
  }, []);

  useEffect(() => {
    const element = holder.current;
    if (!toast || !element) {
      return;
    }
    if (typeof element.showPopover === 'function') {
      element.hidePopover();
      element.showPopover();
    }
    const timer = setTimeout(() => setToast(null), toast.tone === 'done' ? 3000 : 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={say}>
      {children}
      <div
        ref={holder}
        popover="manual"
        role="status"
        className="pointer-events-none fixed inset-x-0 top-auto bottom-6 m-0 w-full max-w-none justify-center border-0 bg-transparent px-4 py-0 [&:popover-open]:flex"
      >
        {toast && (
          <div
            key={toast.id}
            className="enter flex max-w-xl items-center gap-3 rounded-control bg-ink px-5 py-3 font-bold text-surface"
          >
            {toast.tone === 'done' ? (
              <Check aria-hidden className="size-5 flex-none text-accent" strokeWidth={3} />
            ) : (
              <TriangleAlert
                aria-hidden
                className="size-5 flex-none text-accent"
                strokeWidth={2.5}
              />
            )}
            <span>{toast.text}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
