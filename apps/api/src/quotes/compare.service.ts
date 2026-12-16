import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { sortQuotes } from '@fahr24/comparison-engine';
import type { CompareRequest, CompareResponse, Quote } from '@fahr24/contracts';
import type { ProviderRegistry, QuoteInput, QuoteProvider } from '@fahr24/provider-sdk';
import { Metrics } from '../metrics/metrics.service';
import { PROVIDER_REGISTRY, PROVIDER_TIMEOUT_MS } from './quotes.tokens';

interface ProviderOutcome {
  quotes: Quote[];
  warning?: string;
}

const DEFAULT_SORT = 'price';

@Injectable()
export class CompareService {
  private readonly logger = new Logger(CompareService.name);

  constructor(
    @Inject(PROVIDER_REGISTRY) private readonly registry: ProviderRegistry,
    @Inject(PROVIDER_TIMEOUT_MS) private readonly timeoutMs: number,
    private readonly metrics: Metrics,
  ) {}

  async compare(request: CompareRequest): Promise<CompareResponse> {
    const startedAt = Date.now();
    this.metrics.increment('compare_requests_total');
    const input: QuoteInput = { pickup: request.pickup, destination: request.destination };
    const outcomes = await Promise.all(this.registry.list().map((p) => this.collect(p, input)));
    const quotes = outcomes.flatMap((o) => o.quotes);
    this.metrics.observeLatency('compare_latency_ms', Date.now() - startedAt);
    return {
      requestId: randomUUID(),
      retrievedAt: new Date().toISOString(),
      options: sortQuotes(quotes, request.sortBy ?? DEFAULT_SORT),
      warnings: outcomes.flatMap((o) => (o.warning ? [o.warning] : [])),
    };
  }

  /** A failing or slow provider yields a warning, never an error. Only provider id and error type are logged. */
  private async collect(provider: QuoteProvider, input: QuoteInput): Promise<ProviderOutcome> {
    try {
      return { quotes: await this.withTimeout(provider.quote(input)) };
    } catch (err) {
      const reason = err instanceof TimeoutError ? 'timed out' : 'unavailable';
      this.metrics.increment('provider_unavailable_total', {
        provider: provider.id,
        outcome: reason === 'timed out' ? 'timeout' : 'error',
      });
      this.logger.warn('provider=' + provider.id + ' ' + reason + ' type=' + (err as Error)?.name);
      return { quotes: [], warning: 'Provider ' + provider.id + ' ' + reason };
    }
  }

  private withTimeout<T>(work: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new TimeoutError()), this.timeoutMs);
    });
    return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
  }
}

class TimeoutError extends Error {
  constructor() {
    super('provider timeout');
    this.name = 'TimeoutError';
  }
}
