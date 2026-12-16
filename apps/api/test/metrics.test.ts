import { describe, expect, it } from 'vitest';
import { MetricsService } from '../src/metrics/metrics.service';

describe('MetricsService', () => {
  it('counts events per label set', () => {
    const m = new MetricsService();
    m.increment('compare_requests_total');
    m.increment('compare_requests_total');
    m.increment('provider_unavailable_total', { provider: 'demo', outcome: 'timeout' });
    expect(m.snapshot().counters).toEqual({
      compare_requests_total: 2,
      'provider_unavailable_total{outcome=timeout,provider=demo}': 1,
    });
  });

  it('buckets latency', () => {
    const m = new MetricsService();
    [50, 300, 99999].forEach((ms) => m.observeLatency('compare_latency_ms', ms));
    expect(m.snapshot().latency.compare_latency_ms).toEqual({ le_100: 1, le_500: 1, '+Inf': 1 });
  });

  it('drops unknown label keys and PII-shaped label values', () => {
    const m = new MetricsService();
    m.increment('x_total', {
      provider: '52.52,13.40',
      pickup: 'demo',
      status: 'a@b.com',
      outcome: 'error',
    });
    const snap = JSON.stringify(m.snapshot());
    expect(snap).toBe('{"counters":{"x_total{outcome=error}":1},"latency":{}}');
  });
});
