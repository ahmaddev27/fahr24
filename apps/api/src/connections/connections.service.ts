import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ConnectionProviderId,
  type AuthorizeResponse,
  type CallbackRequest,
  type Connection,
  type ConnectionsListResponse,
} from '@fahr24/contracts';
import {
  CONNECTIONS_REPOSITORY,
  CONNECTIONS_SETTINGS,
  OAUTH_FLOW_STORE,
  OAUTH_PROVIDERS,
} from './connections.tokens';
import type {
  ConnectionsRepository,
  ConnectionsSettings,
  OAuthFlowStore,
  OAuthProviderGateway,
} from './connections.types';
import { randomToken, s256Challenge } from './pkce';

export type OAuthProviders = Partial<Record<ConnectionProviderId, OAuthProviderGateway>>;

/**
 * OAuth 2.0 Authorization Code + PKCE (S256) skeleton. A provider without a gateway is not available (409).
 * Never log the code, state, verifier or redirect URI.
 */
@Injectable()
export class ConnectionsService {
  constructor(
    @Inject(CONNECTIONS_REPOSITORY) private readonly repo: ConnectionsRepository | null,
    @Inject(OAUTH_FLOW_STORE) private readonly flows: OAuthFlowStore,
    @Inject(OAUTH_PROVIDERS) private readonly providers: OAuthProviders,
    @Inject(CONNECTIONS_SETTINGS) private readonly settings: ConnectionsSettings,
  ) {}

  async list(userId: string): Promise<ConnectionsListResponse> {
    return { connections: await this.repository().list(userId) };
  }

  async authorize(
    userId: string,
    rawProvider: string,
    redirectUri: string,
  ): Promise<AuthorizeResponse> {
    const provider = parseProvider(rawProvider);
    const gateway = this.gatewayFor(provider);
    if (!this.settings.redirectUriAllowlist.includes(redirectUri)) {
      throw new BadRequestException({
        code: 'REDIRECT_URI_NOT_ALLOWED',
        message: 'redirectUri is not allowed',
      });
    }
    const codeVerifier = randomToken();
    const state = randomToken();
    const expiresAtMs = Date.now() + this.settings.flowTtlMs;
    this.flows.save({ state, userId, provider, redirectUri, codeVerifier, expiresAtMs });
    const { authorizeUrl } = gateway.authorize({
      state,
      codeChallenge: s256Challenge(codeVerifier),
      redirectUri,
    });
    return { authorizeUrl, state, expiresAt: new Date(expiresAtMs).toISOString() };
  }

  async callback(
    userId: string,
    rawProvider: string,
    { code, state }: CallbackRequest,
  ): Promise<Connection> {
    const provider = parseProvider(rawProvider);
    const gateway = this.gatewayFor(provider);
    const repository = this.repository();
    const flow = this.flows.takeIf(state, (f) => f.userId === userId && f.provider === provider);
    if (!flow) {
      throw new BadRequestException({
        code: 'INVALID_STATE',
        message: 'Authorization state is invalid or expired',
      });
    }
    if (!(await gateway.exchange({ code, codeVerifier: flow.codeVerifier }))) {
      throw new BadRequestException({
        code: 'INVALID_GRANT',
        message: 'Authorization code could not be verified',
      });
    }
    return repository.upsert(userId, provider);
  }

  /** Idempotent: disconnecting something that is not connected still succeeds. */
  async disconnect(userId: string, rawProvider: string): Promise<void> {
    const provider = parseProvider(rawProvider);
    const removed = await this.repository().deleteByProvider(userId, provider);
    const gateway = this.providers[provider];
    if (gateway) await Promise.all(removed.map((c) => gateway.revoke(c.id)));
  }

  private gatewayFor(provider: ConnectionProviderId): OAuthProviderGateway {
    const gateway = this.providers[provider];
    if (gateway) return gateway;
    throw new ConflictException({
      code: 'PROVIDER_NOT_AVAILABLE',
      message: 'This provider is not available',
    });
  }

  private repository(): ConnectionsRepository {
    if (this.repo) return this.repo;
    throw new HttpException(
      { code: 'CONNECTIONS_DISABLED', message: 'Connections are not available' },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

function parseProvider(raw: string): ConnectionProviderId {
  const parsed = ConnectionProviderId.safeParse(raw);
  if (parsed.success) return parsed.data;
  throw new NotFoundException({ code: 'PROVIDER_NOT_FOUND', message: 'Unknown provider' });
}
