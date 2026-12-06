import { describe, expect, it } from 'vitest';
import { fakeServer, Refuse } from '../test/server';
import { ApiError, post, query } from './client';
import { errorText } from './errorText';

describe('api client', () => {
  it('sends the CSRF token and the retry key', async () => {
    const server = fakeServer({ 'POST /admin/thing': { ok: true } });
    await post('/admin/thing', { amount: 5 }, 'key-12345678');
    const [call] = server.sent('POST', '/admin/thing');
    expect(call.headers['X-CSRF-Token']).toBe('token-1');
    expect(call.headers['Idempotency-Key']).toBe('key-12345678');
    expect(call.body).toEqual({ amount: 5 });
  });

  it('fetches a fresh token once when the old one is refused', async () => {
    let tries = 0;
    const server = fakeServer({
      'POST /admin/thing': () => {
        tries += 1;
        return tries === 1 ? new Refuse(403, 'csrf_failed') : { ok: true };
      },
    });
    await expect(post('/admin/thing')).resolves.toEqual({ ok: true });
    expect(server.sent('GET', '/admin/auth/csrf')).toHaveLength(2);
  });

  it('keeps the server message', async () => {
    fakeServer({ 'POST /admin/thing': new Refuse(409, 'daily_coin_limit', 'Limit reached.') });
    const failure = await post('/admin/thing').catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ApiError);
    expect(errorText(failure)).toBe('Limit reached.');
  });

  it('leaves out empty filters', () => {
    expect(query('/admin/players', { search: '', status: undefined, offset: 0 })).toBe(
      '/admin/players?offset=0',
    );
  });
});
