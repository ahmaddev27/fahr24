import type { Connection } from '@fahr24/contracts';
import { describe, expect, it, vi } from 'vitest';
import type { ConnectionsClient } from '../api/connections';
import { ConnectionsController } from './connectionsController';
import type { AuthorizationBrowser } from './ports';

const REDIRECT = 'fahr24://oauth/callback';
const mockConnection: Connection = {
  id: 'c1',
  provider: 'mock',
  status: 'CONNECTED',
  createdAt: '2026-12-16T10:00:00.000Z',
};
const authorization = {
  authorizeUrl: 'fahr24://oauth/callback?code=c&state=s',
  state: 's',
  expiresAt: '2026-12-16T10:10:00.000Z',
};

function setup(api: Partial<ConnectionsClient> = {}, browser: Partial<AuthorizationBrowser> = {}) {
  const client: ConnectionsClient = {
    list: vi.fn().mockResolvedValue({ status: 'success', connections: [] }),
    authorize: vi.fn().mockResolvedValue({ status: 'success', authorization }),
    callback: vi.fn().mockResolvedValue({ status: 'success', connection: mockConnection }),
    disconnect: vi.fn().mockResolvedValue({ status: 'success' }),
    ...api,
  };
  const fakeBrowser: AuthorizationBrowser = {
    authorize: vi.fn().mockResolvedValue({ status: 'success', code: 'c', state: 's' }),
    ...browser,
  };
  const controller = new ConnectionsController({
    api: client,
    browser: fakeBrowser,
    redirectUri: REDIRECT,
  });
  return { controller, client, browser: fakeBrowser };
}

describe('ConnectionsController', () => {
  it('starts loading and becomes ready with the list', async () => {
    const { controller } = setup();
    expect(controller.getState()).toEqual({ status: 'loading' });
    await controller.load();
    expect(controller.getState()).toEqual({
      status: 'ready',
      connections: [],
      unavailable: [],
      busy: null,
      error: null,
    });
  });

  it('becomes guest on unauthorized', async () => {
    const { controller } = setup({
      list: vi.fn().mockResolvedValue({ status: 'error', kind: 'unauthorized' }),
    });
    await controller.load();
    expect(controller.getState()).toEqual({ status: 'guest' });
  });

  it('surfaces other load failures as error', async () => {
    const { controller } = setup({
      list: vi.fn().mockResolvedValue({ status: 'error', kind: 'network' }),
    });
    await controller.load();
    expect(controller.getState()).toEqual({ status: 'error', kind: 'network' });
  });

  it('connects mock: authorize, browser, callback, refresh', async () => {
    const { controller, client, browser } = setup();
    await controller.load();
    vi.mocked(client.list).mockResolvedValue({ status: 'success', connections: [mockConnection] });
    await controller.connect('mock');
    expect(client.authorize).toHaveBeenCalledWith('mock', REDIRECT);
    expect(browser.authorize).toHaveBeenCalledWith(authorization.authorizeUrl, REDIRECT);
    expect(client.callback).toHaveBeenCalledWith('mock', { code: 'c', state: 's' });
    expect(controller.getState()).toMatchObject({
      status: 'ready',
      connections: [mockConnection],
      busy: null,
      error: null,
    });
  });

  it('does nothing visible when the user cancels the browser', async () => {
    const { controller, client } = setup(
      {},
      { authorize: vi.fn().mockResolvedValue({ status: 'cancelled' }) },
    );
    await controller.load();
    await controller.connect('mock');
    expect(client.callback).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      status: 'ready',
      connections: [],
      busy: null,
      error: null,
    });
  });

  it('reports browserFailed without leaking the thrown message', async () => {
    const { controller } = setup(
      {},
      { authorize: vi.fn().mockRejectedValue(new Error('fahr24://x?code=secret')) },
    );
    await controller.load();
    await controller.connect('mock');
    expect(controller.getState()).toMatchObject({ status: 'ready', error: 'browserFailed' });
  });

  it('shows mock as unavailable when the server returns 409, never connected', async () => {
    const { controller, client } = setup({
      authorize: vi.fn().mockResolvedValue({ status: 'error', kind: 'providerUnavailable' }),
    });
    await controller.load();
    await controller.connect('mock');
    expect(client.callback).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      status: 'ready',
      connections: [],
      unavailable: ['mock'],
      error: 'providerUnavailable',
    });
  });

  it.each(['uber', 'bolt', 'freenow'] as const)('never authorizes %s', async (provider) => {
    const { controller, client, browser } = setup();
    await controller.load();
    await controller.connect(provider);
    expect(client.authorize).not.toHaveBeenCalled();
    expect(browser.authorize).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ status: 'ready', connections: [] });
  });

  it('disconnects via DELETE and refreshes', async () => {
    const { controller, client } = setup({
      list: vi.fn().mockResolvedValue({ status: 'success', connections: [mockConnection] }),
    });
    await controller.load();
    vi.mocked(client.list).mockResolvedValue({ status: 'success', connections: [] });
    await controller.disconnect('mock');
    expect(client.disconnect).toHaveBeenCalledWith('mock');
    expect(controller.getState()).toMatchObject({ status: 'ready', connections: [], error: null });
  });

  it('moves to guest when the session expires mid-action', async () => {
    const { controller } = setup({
      disconnect: vi.fn().mockResolvedValue({ status: 'error', kind: 'unauthorized' }),
    });
    await controller.load();
    await controller.disconnect('mock');
    expect(controller.getState()).toEqual({ status: 'guest' });
  });

  it('ignores actions while busy', async () => {
    const { controller, client } = setup();
    await controller.load();
    const first = controller.connect('mock');
    await controller.connect('mock');
    await first;
    expect(client.authorize).toHaveBeenCalledTimes(1);
  });

  it('notifies subscribers', async () => {
    const { controller } = setup();
    const listener = vi.fn();
    controller.subscribe(listener);
    await controller.load();
    expect(listener).toHaveBeenCalled();
  });
});
