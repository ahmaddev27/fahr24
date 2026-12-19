import { z } from 'zod';
import { AuthProviderId } from './auth';
import { Connection } from './connections';
import { Favorite } from './favorites';

const isoDateTime = z.string().datetime({ offset: true });

/** What a user can consent to. TERMS and PRIVACY_POLICY are acceptances; ANALYTICS and MARKETING are optional. */
export const ConsentType = z.enum(['TERMS', 'PRIVACY_POLICY', 'ANALYTICS', 'MARKETING']);
export type ConsentType = z.infer<typeof ConsentType>;

export const ConsentInput = z.object({ consentType: ConsentType, granted: z.boolean() });
export type ConsentInput = z.infer<typeof ConsentInput>;

/** Append-only: every grant or withdrawal is a new event. */
export const ConsentEvent = ConsentInput.extend({ id: z.string().min(1), createdAt: isoDateTime });
export type ConsentEvent = z.infer<typeof ConsentEvent>;

export const ConsentStateResponse = z.object({ consents: z.array(ConsentEvent) });
export type ConsentStateResponse = z.infer<typeof ConsentStateResponse>;

export const AuditAction = z.enum([
  'CONSENT_GRANTED',
  'CONSENT_WITHDRAWN',
  'EXPORT_REQUESTED',
  'ACCOUNT_DELETED',
]);
export type AuditAction = z.infer<typeof AuditAction>;

/** Carries no metadata on purpose: never coordinates, addresses, emails or tokens. */
export const AuditEvent = z.object({
  id: z.string().min(1),
  action: AuditAction,
  createdAt: isoDateTime,
});
export type AuditEvent = z.infer<typeof AuditEvent>;

/** GDPR Art. 15/20 export: everything stored about the authenticated user, and nobody else. */
export const DataExport = z.object({
  exportedAt: isoDateTime,
  profile: z.object({
    id: z.string().min(1),
    authProvider: AuthProviderId,
    email: z.string().nullable(),
    createdAt: isoDateTime,
  }),
  favorites: z.array(Favorite),
  consentEvents: z.array(ConsentEvent),
  auditEvents: z.array(AuditEvent),
  /** Provider links only; the model holds no tokens or credentials. */
  connections: z.array(Connection),
});
export type DataExport = z.infer<typeof DataExport>;
