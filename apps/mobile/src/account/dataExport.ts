import type { GdprClient, GdprErrorKind } from '../api/gdpr';

export type ExportFailureKind = GdprErrorKind | 'shareFailed';

export type ExportState =
  | { status: 'idle' }
  | { status: 'busy' }
  | { status: 'shared' }
  | { status: 'dismissed' }
  | { status: 'error'; kind: ExportFailureKind };

export type ShareOutcome = 'shared' | 'dismissed';
export type ShareText = (message: string) => Promise<ShareOutcome>;

/** Fetches the export and hands the JSON text to the share sheet. Never logs or keeps the content. */
export async function runDataExport(client: GdprClient, share: ShareText): Promise<ExportState> {
  const result = await client.exportData();
  if (result.status === 'error') return result;
  try {
    return { status: await share(JSON.stringify(result.data, null, 2)) };
  } catch {
    return { status: 'error', kind: 'shareFailed' };
  }
}

/** i18n key for the screen-reader announcement of a state, or null when nothing should be said. */
export function exportAnnouncementKey(state: ExportState): string | null {
  switch (state.status) {
    case 'busy':
      return 'account.export.busy';
    case 'shared':
      return 'account.export.done';
    case 'error':
      return 'account.export.failed';
    default:
      return null;
  }
}
