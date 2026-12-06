const numbers = new Intl.NumberFormat('en-US');
const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const longDay = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

export const number = (value: number) => numbers.format(value);

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${number(count)} ${count === 1 ? one : many}`;

export const signed = (value: number) => (value > 0 ? `+${number(value)}` : number(value));

export function date(value: string, now = new Date()) {
  const when = new Date(value);
  return (when.getFullYear() === now.getFullYear() ? shortDay : longDay).format(when);
}

export function ago(value: string | null, now = new Date()) {
  if (!value) {
    return 'Not yet';
  }
  const minutes = Math.floor((now.getTime() - new Date(value).getTime()) / 60000);
  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return plural(hours, 'hour') + ' ago';
  }
  const days = Math.floor(hours / 24);
  if (days === 1) {
    return 'Yesterday';
  }
  return days < 7 ? `${days} days ago` : date(value, now);
}

export function dateTime(value: string, now = new Date()) {
  return `${date(value, now)}, ${clock.format(new Date(value))}`;
}

export function playTime(seconds: number) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

export function toLocalInput(value: Date) {
  const shifted = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

export function looksLikePhone(value: string) {
  return /^\+?[0-9][0-9\s-]{5,}$/.test(value.trim());
}
