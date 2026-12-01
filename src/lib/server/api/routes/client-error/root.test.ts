import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/persistentRateLimit', () => ({
  checkPersistentRateLimit: async () => ({ allowed: true, retryAfterSeconds: 0 })
}));

import { handleClientErrorPost } from './root';

describe('POST /api/v1/client-error', () => {
  it('responde 204 sem corpo', async () => {
    const request = new Request('https://www.vtur.app/api/v1/client-error', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://www.vtur.app' },
      body: JSON.stringify({ message: 'x', page: '/auth/login' })
    });
    const res = await handleClientErrorPost({
      request,
      url: new URL(request.url),
      getClientAddress: () => '1.2.3.4',
      platform: undefined
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe('');
  });
});
