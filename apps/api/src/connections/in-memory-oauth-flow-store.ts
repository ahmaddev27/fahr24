import type { OAuthFlow, OAuthFlowStore } from "./connections.types";

/** Flows live only here, briefly. They hold the PKCE verifier, so they are never persisted. */
export class InMemoryOAuthFlowStore implements OAuthFlowStore {
  private readonly flows = new Map<string, OAuthFlow>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  save(flow: OAuthFlow): void {
    this.sweep();
    this.flows.set(flow.state, flow);
  }

  take(state: string): OAuthFlow | null {
    const flow = this.flows.get(state);
    this.flows.delete(state);
    return flow && flow.expiresAtMs > this.now() ? flow : null;
  }

  private sweep(): void {
    for (const [state, flow] of this.flows) if (flow.expiresAtMs <= this.now()) this.flows.delete(state);
  }
}
