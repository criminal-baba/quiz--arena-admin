const VARIANTS = {
  primary: 'bg-strong text-on-primary border-0',
  secondary: 'border-2 border-line bg-surface text-ink',
  danger: 'border-2 border-line bg-surface text-danger',
  good: 'border-2 border-line bg-surface text-success',
  accent: 'border-0 bg-accent text-on-accent',
  plain: 'border-0 bg-surface text-primary',
  plainDanger: 'border-0 bg-surface text-danger',
  link: 'border-0 bg-transparent text-primary',
  linkDanger: 'border-0 bg-transparent text-danger',
};

const SIZES = {
  md: 'min-h-11 px-4 text-body',
  lg: 'min-h-12 px-5 text-body',
  xl: 'min-h-14 px-6 text-section',
};

export type ButtonStyle = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

export function buttonClass({ variant = 'primary', size = 'md' }: ButtonStyle = {}) {
  return `press inline-flex items-center justify-center gap-2 rounded-control font-bold disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]}`;
}
