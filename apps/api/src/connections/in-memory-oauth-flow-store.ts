import type { OAuthFlow, OAuthFlowStore } from './connections.types';

/** Flows live only here, briefly. They hold the PKCE verifier, so they are never persisted. */
export class InMemoryOAuthFlowStore implements OAuthFlowStore {
  private readonly flows = new Map<string, OAuthFlow>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  save(flow: OAuthFlow): void {
    this.sweep();
    this.flows.set(flow.state, flow);
  }

  takeIf(state: string, owns: (flow: OAuthFlow) => boolean): OAuthFlow | null {
    const flow = this.flows.get(state);
    if (!flow) return null;
    if (flow.expiresAtMs <= this.now()) {
      this.flows.delete(state);
      return null;
    }
    if (!owns(flow)) return null;
    this.flows.delete(state);
    return flow;
  }

  private sweep(): void {
    for (const [state, flow] of this.flows)
      if (flow.expiresAtMs <= this.now()) this.flows.delete(state);
  }
}
