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
    };
    expect(DataExport.parse(doc)).toEqual(doc);
  });
});
