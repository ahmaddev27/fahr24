import { describe, expect, it, vi } from 'vitest';
import { createGdprClient } from './gdpr';

const dataExport = {
  exportedAt: '2026-12-19T10:00:00.000Z',
  profile: {
    id: 'u1',
    authProvider: 'apple',
    email: null,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  favorites: [],
  consentEvents: [],
  auditEvents: [],
  connections: [],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function setup(response: Response | Error, token: string | null = 'tok') {
  const fetchImpl = vi.fn();
  if (response instanceof Error) fetchImpl.mockRejectedValue(response);
  else fetchImpl.mockResolvedValue(response);
  const client = createGdprClient({
    baseUrl: 'https://api.test',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    getAccessToken: () => token,
  });
  return { fetchImpl, client };
}

describe('gdpr client', () => {
  it('fetches the export with the Bearer token and parses it', async () => {
    const { client, fetchImpl } = setup(json(dataExport));
    expect(await client.exportData()).toEqual({ status: 'success', data: dataExport });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/me/export');
    const init = fetchImpl.mock.calls[0]?.[1] as RequestInit;
    expect(init.method).toBe('GET');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
  });

  it.each([401, 403])('maps %i to unauthorized', async (status) => {
    const { client } = setup(json({}, status));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'unauthorized' });
  });

  it('maps 429 to rateLimited', async () => {
    const { client } = setup(json({}, 429));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'rateLimited' });
  });

  it('maps other failures to server', async () => {
    const { client } = setup(json({}, 500));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'server' });
  });

  it('reports invalid JSON as invalidResponse', async () => {
    const { client } = setup(new Response('not json', { status: 200 }));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('reports a body that fails the schema as invalidResponse', async () => {
    const { client } = setup(json({ exportedAt: 'nope' }));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'invalidResponse' });
  });

  it('reports network failures without leaking the error', async () => {
    const { client } = setup(new Error('boom user@example.com'));
    expect(await client.exportData()).toEqual({ status: 'error', kind: 'network' });
  });
});
