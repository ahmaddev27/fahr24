import { describe, expect, it } from 'vitest';
import { REDACTED, redactArgument, redactContext, redactText } from '../src/logging/redact';

const EMAIL = 'rider@example.com';
const KEY = 'AIzaSyA1234567890abcdefghijklmnopqrstu';

describe('redactContext', () => {
  it('keeps allow-listed fields and drops everything else', () => {
    const out = redactContext({
      requestId: 'r1',
      provider: 'demo',
      statusCode: 502,
      durationMs: 12,
      pickup: { lat: 52.5200066, lng: 13.404954 },
      address: 'Alexanderplatz 1, Berlin',
      email: EMAIL,
      mapsKey: KEY,
    });
    expect(out).toEqual({
      requestId: 'r1',
      provider: 'demo',
      statusCode: 502,
      durationMs: 12,
      pickup: REDACTED,
      address: REDACTED,
      email: REDACTED,
      mapsKey: REDACTED,
    });
  });

  it('scrubs PII patterns inside allow-listed string values', () => {
    const out = redactContext({ code: 'failed for ' + EMAIL + ' at 52.520007, 13.404954' });
    expect(JSON.stringify(out)).not.toMatch(/example\.com|52\.52|13\.40/);
  });
});

describe('redactText / redactArgument', () => {
  it('masks emails, coordinate pairs, coordinate fields, keys and bearer tokens', () => {
    const text = redactText(
      'a ' + EMAIL + ' b 52.520007,13.404954 lat=52.5 key=' + KEY + ' Bearer abc.def',
    );
    expect(text).not.toMatch(/example|52\.5|13\.4|AIza|abc\.def/);
  });

  it('reduces Errors to their name only', () => {
    expect(redactArgument(new TypeError('boom ' + EMAIL))).toEqual({ errorName: 'TypeError' });
  });
});

describe('compare payload', () => {
  it('leaves no coordinate, address or email in the serialized log output', () => {
    const request = {
      pickup: { lat: 52.5200066, lng: 13.404954, address: 'Alexanderplatz 1' },
      destination: { lat: 52.3666, lng: 13.5033, address: 'BER Airport' },
      email: EMAIL,
      requestId: 'req-1',
    };
    const out = JSON.stringify([redactContext(request), redactArgument(request)]);
    for (const leaked of [
      '52.5200066',
      '13.404954',
      '52.3666',
      '13.5033',
      'Alexanderplatz',
      'BER Airport',
      EMAIL,
    ]) {
      expect(out).not.toContain(leaked);
    }
    expect(out).toContain('req-1');
  });
});

describe('serialized request text', () => {
  it('masks coordinates and emails embedded in JSON text', () => {
    const text = redactText(JSON.stringify({ lat: 52.5200066, lng: 13.404954, email: EMAIL }));
    expect(text).not.toMatch(/52\.52|13\.40|example\.com/);
  });
});
