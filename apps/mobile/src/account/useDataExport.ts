import { useMemo, useState } from 'react';
import { Share } from 'react-native';
import { getGdprClient } from '../api/gdpr';
import { useAccessTokenGetter } from '../auth/AuthProvider';
import { singleFlight } from './singleFlight';
import { runDataExport, type ExportState, type ShareOutcome } from './dataExport';

async function shareText(message: string): Promise<ShareOutcome> {
  const result = await Share.share({ message });
  return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
}

/** Runs the GDPR export and the share sheet; `attempts` changes per run so repeats are announced. */
export function useDataExport() {
  const getAccessToken = useAccessTokenGetter();
  const client = useMemo(() => getGdprClient(getAccessToken), [getAccessToken]);
  const [state, setState] = useState<ExportState>({ status: 'idle' });
  const [attempts, setAttempts] = useState(0);
  // Memoised per client so the in-flight guard survives re-renders between taps.
  const start = useMemo(
    () =>
      singleFlight(async () => {
        setAttempts((n) => n + 1);
        setState({ status: 'busy' });
        setState(await runDataExport(client, shareText));
        setAttempts((n) => n + 1);
      }),
    [client],
  );
  return { state, attempts, start };
}
