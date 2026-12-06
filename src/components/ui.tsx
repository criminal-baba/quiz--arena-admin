import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { buttonClass, type ButtonStyle } from './buttonClass';

export function Button({
  variant,
  size,
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return (
    <button type={type} className={`${buttonClass({ variant, size })} ${className}`} {...rest} />
  );
}

const TONES = {
  good: 'bg-success-soft text-success',
  warn: 'bg-warning text-warning-ink',
  bad: 'bg-danger-soft text-danger',
  strong: 'bg-tint-strong text-primary-deep',
  quiet: 'bg-tint text-muted',
};

export type Tone = keyof typeof TONES;

export function Chip({ tone = 'quiet', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-chip px-2.5 text-small font-bold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Avatar({ text, accent = false }: { text: string; accent?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-9 flex-none items-center justify-center rounded-chip text-small font-bold ${
        accent ? 'bg-accent text-on-accent' : 'bg-tint-strong text-primary-deep'
      }`}
    >
      {text}
    </span>
  );
}

export function Panel({
  title,
  action,
  tinted = false,
  className = '',
  children,
}: {
  title?: string;
  action?: ReactNode;
  tinted?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`flex min-w-0 flex-col gap-3 rounded-panel border-2 p-5 ${
        tinted ? 'border-tint bg-tint' : 'border-line'
      } ${className}`}
    >
      {title && (
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="text-section font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-small text-muted">{label}</div>
      <div className="text-title font-bold">{value}</div>
      {note && <div className="text-small text-muted">{note}</div>}
    </div>
  );
}

export function Bar({
  share,
  tone = 'primary',
  height = 'h-2',
}: {
  share: number;
  tone?: 'primary' | 'warn' | 'accent';
  height?: string;
}) {
  const fill = { primary: 'bg-primary', warn: 'bg-warning-edge', accent: 'bg-accent' }[tone];
  const track = { primary: 'bg-tint-strong', warn: 'bg-tint-strong', accent: 'bg-primary-deep' };
  return (
    <span aria-hidden className={`block overflow-hidden rounded-bar ${height} ${track[tone]}`}>
      <span
        className={`grow-across block ${height} ${fill}`}
        style={{ transform: `scaleX(${Math.min(Math.max(share, 0), 1)})` }}
      />
    </span>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-1 rounded-control bg-tint p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`press min-h-9 rounded-chip border-0 px-3.5 font-bold ${
            option.value === value ? 'bg-ink text-surface' : 'bg-transparent text-muted'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  label,
  checked,
  onChange,
  disabled,
  large = false,
  children,
  className = '',
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  large?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`press flex min-h-11 items-center gap-3 border-0 bg-transparent p-0 font-bold disabled:opacity-40 ${className}`}
    >
      <span
        aria-hidden
        className={`block flex-none rounded-full p-1 transition-colors duration-200 ${
          large ? 'h-8 w-15' : 'h-7 w-12'
        } ${checked ? (large ? 'bg-accent' : 'bg-primary') : 'bg-switch-off'}`}
      >
        <span
          className={`block rounded-full bg-surface transition-transform duration-200 ${
            large ? 'size-6' : 'size-5'
          } ${checked ? (large ? 'translate-x-7' : 'translate-x-5') : 'translate-x-0'}`}
        />
      </span>
      {children}
    </button>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
      <h1 className="text-title font-bold">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}

export function Notches({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dot = size === 'sm' ? 'size-5 -top-3' : 'size-6 -top-3.5';
  return (
    <>
      <span
        aria-hidden
        className={`absolute rounded-full bg-surface ${dot} ${size === 'sm' ? '-left-2.5' : '-left-3'}`}
      />
      <span
        aria-hidden
        className={`absolute rounded-full bg-surface ${dot} ${size === 'sm' ? '-right-2.5' : '-right-3'}`}
      />
    </>
  );
}

export function Table({
  label,
  columns,
  heads,
  minWidth,
  endLast = false,
  children,
}: {
  label: string;
  columns: string;
  heads: string[];
  minWidth: string;
  endLast?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-panel border-2 border-line">
      <div role="table" aria-label={label} className={minWidth}>
        <div
          role="row"
          className={`grid items-center gap-3 bg-tint px-5 py-2.5 text-small font-bold text-muted ${columns}`}
        >
          {heads.map((head, index) => (
            <span
              role="columnheader"
              key={head}
              className={endLast && index === heads.length - 1 ? 'text-right' : undefined}
            >
              {head}
            </span>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
