import { ApiError } from './client';

const FIELD_NAMES: Record<string, string> = {
  text_en: 'Question in English',
  text_bn: 'Question in Bangla',
  options_en: 'English options',
  options_bn: 'Bangla options',
  title_en: 'Title in English',
  title_bn: 'Title in Bangla',
  body_en: 'Text in English',
  body_bn: 'Text in Bangla',
  display_name: 'Name',
  note: 'Note',
  amount: 'Amount',
  username: 'Username',
};

export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong. Try again.';
  }
  if (error.code === 'network') {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (error.status === 429) {
    return error.retryAfter
      ? `Too many tries. Wait ${error.retryAfter} seconds.`
      : 'Too many tries. Wait a moment.';
  }
  if (error.code === 'not_authenticated') {
    return 'Your session ended. Sign in again.';
  }
  if (error.code === 'validation_error' && error.details.length > 0) {
    const [first] = error.details;
    const name = first.field.split('.').find((part) => part in FIELD_NAMES);
    const problem = first.message.replace(/^Value error, /, '');
    return name ? `${FIELD_NAMES[name]}: ${problem}` : `Check the form: ${problem}`;
  }
  return error.message === error.code ? 'Something went wrong. Try again.' : error.message;
}
