import type { AuditAction, ConsentEvent, ConsentInput, DataExport } from '@fahr24/contracts';

/**
 * Persistence port for consent, export and erasure. Every method takes the owner id from the
 * verified token. A null/false result means the user row no longer exists (deleted account).
 */
export interface GdprRepository {
  /** Appends a consent event and its audit event atomically. */
  recordConsent(
    userId: string,
    input: ConsentInput,
    action: AuditAction,
  ): Promise<ConsentEvent | null>;
  /** Full consent history, oldest first. */
  listConsents(userId: string): Promise<ConsentEvent[] | null>;
  /** Writes EXPORT_REQUESTED and reads the data of that user in one transaction. */
  exportUserData(userId: string): Promise<DataExport | null>;
  /**
   * Erases the user and everything cascading from it (favorites, consent events, audit events),
   * then keeps one anonymous ACCOUNT_DELETED audit row with no user reference. False if already gone.
   */
  deleteAccount(userId: string): Promise<boolean>;
}
