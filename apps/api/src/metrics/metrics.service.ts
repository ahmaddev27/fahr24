import { Injectable } from '@nestjs/common';

export const LATENCY_BUCKETS_MS: readonly number[] = [100, 250, 500, 1000, 2500, 5000];
const ALLOWED_LABELS: ReadonlySet<string> = new Set(['provider', 'status', 'outcome']);
/** Must start with a letter: rules out coordinates, emails and addresses as label values. */
const SAFE_LABEL_VALUE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export type MetricLabels = Readonly<Record<string, string>>;
export interface MetricsSnapshot {
  counters: Record<string, number>;
  latency: Record<string, Record<string, number>>;
}

export abstract class Metrics {
  abstract increment(name: string, labels?: MetricLabels): void;
  abstract observeLatency(name: string, ms: number): void;
  abstract snapshot(): MetricsSnapshot;
}

/** In-memory, dependency-free default. Unknown label keys and unsafe label values are dropped, not recorded. */
@Injectable()
export class MetricsService extends Metrics {
  private readonly counters = new Map<string, number>();
  private readonly latency = new Map<string, Map<string, number>>();

  increment(name: string, labels: MetricLabels = {}): void {
    const key = seriesKey(name, labels);
    this.counters.set(key, (this.counters.get(key) ?? 0) + 1);
  }

  observeLatency(name: string, ms: number): void {
    const buckets = this.latency.get(name) ?? new Map<string, number>();
    const bucket = bucketFor(ms);
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    this.latency.set(name, buckets);
  }

  snapshot(): MetricsSnapshot {
    return {
      counters: Object.fromEntries(this.counters),
      latency: Object.fromEntries([...this.latency].map(([n, b]) => [n, Object.fromEntries(b)])),
    };
  }
}

function bucketFor(ms: number): string {
  const limit = LATENCY_BUCKETS_MS.find((b) => ms <= b);
  return limit === undefined ? '+Inf' : 'le_' + limit;
}

function seriesKey(name: string, labels: MetricLabels): string {
  const parts = Object.keys(labels)
    .filter((k) => ALLOWED_LABELS.has(k) && SAFE_LABEL_VALUE.test(labels[k] ?? ''))
    .sort()
    .map((k) => k + '=' + labels[k]);
  return parts.length ? name + '{' + parts.join(',') + '}' : name;
}
