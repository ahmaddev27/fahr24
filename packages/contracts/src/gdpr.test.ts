import { describe, expect, it } from 'vitest';
import { AuditEvent, ConsentInput, DataExport } from './index';

describe('gdpr contracts', () => {
  it('accepts a known consent type and rejects unknown ones', () => {
    expect(ConsentInput.safeParse({ consentType: 'ANALYTICS', granted: false }).success).toBe(true);
    expect(ConsentInput.safeParse({ consentType: 'OTHER', granted: true }).success).toBe(false);
    expect(ConsentInput.safeParse({ consentType: 'TERMS' }).success).toBe(false);
  });

  it('audit events have no free-form metadata', () => {
    const parsed = AuditEvent.parse({
      id: 'a',
      action: 'EXPORT_REQUESTED',
      createdAt: '2026-12-16T10:00:00.000Z',
      email: 'x@y.de',
    });
    expect(Object.keys(parsed).sort()).toEqual(['action', 'createdAt', 'id']);
  });

  it('parses a full export document', () => {
    const doc = {
      exportedAt: '2026-12-16T10:00:00.000Z',
      profile: {
        id: 'u',
        authProvider: 'apple',
        email: null,
        createdAt: '2026-12-15T10:00:00.000Z',
      },
      favorites: [],
      consentEvents: [],
      auditEvents: [],
      connections: [
        {
          id: 'c1',
          provider: 'mock',
          status: 'CONNECTED',
          createdAt: '2026-12-15T11:00:00.000Z',
        },
      ],
    };
    expect(DataExport.parse(doc)).toEqual(doc);
  });

  it('requires the connections list and strips owner ids and unknown fields from it', () => {
    const base = {
      exportedAt: '2026-12-16T10:00:00.000Z',
      profile: {
        id: 'u',
        authProvider: 'apple',
        email: null,
        createdAt: '2026-12-15T10:00:00.000Z',
      },
      favorites: [],
      consentEvents: [],
      auditEvents: [],
    };
    expect(DataExport.safeParse(base).success).toBe(false);
    const row = { id: 'c', provider: 'uber', status: 'CONNECTED', createdAt: base.exportedAt };
    const parsed = DataExport.parse({
      ...base,
      connections: [{ ...row, userId: 'u', token: 't' }],
    });
    expect(Object.keys(parsed.connections[0] ?? {}).sort()).toEqual([
      'createdAt',
      'id',
      'provider',
      'status',
    ]);
  });
});
