import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { AUTH_GATEWAY } from '../src/auth/auth.tokens';
import { GUEST_PRINCIPAL, type AuthGateway } from '../src/auth/auth.types';
import { GuestAuthGateway } from '../src/auth/guest-auth.gateway';

describe('GuestAuthGateway', () => {
  const gateway: AuthGateway = new GuestAuthGateway();

  it('resolves an anonymous guest principal with no identity', async () => {
    const principal = await gateway.resolvePrincipal({});
    expect(principal).toEqual({ kind: 'guest' });
    expect(principal).toEqual(GUEST_PRINCIPAL);
  });

  it('ignores any presented credentials: guest never becomes authenticated', async () => {
    const principal = await gateway.resolvePrincipal({ bearerToken: 'anything' });
    expect(principal.kind).toBe('guest');
    expect(JSON.stringify(principal)).not.toContain('anything');
  });
});

describe('AUTH_GATEWAY wiring', () => {
  it('resolves to the guest implementation by default', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register({ NODE_ENV: 'test' })],
    }).compile();
    const gateway = moduleRef.get<AuthGateway>(AUTH_GATEWAY);
    expect(gateway).toBeInstanceOf(GuestAuthGateway);
    expect((await gateway.resolvePrincipal({})).kind).toBe('guest');
  });
});
