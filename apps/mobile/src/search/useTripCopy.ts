import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { useAnnounce } from '../a11y/announce';
import { useLocale } from '../i18n/LocaleProvider';
import { tripClipboardText, type TripParams } from './routeSummary';

export type ActionFeedback = 'copied' | 'copyFailed' | 'openFailed' | null;

/**
 * Feedback for copy and open actions. Every report bumps a nonce so a repeated identical
 * message (second Copy press) is announced again.
 */
export function useActionFeedback(): {
  feedback: ActionFeedback;
  report: (next: ActionFeedback) => void;
} {
  const { t } = useLocale();
  const [feedback, setFeedback] = useState<ActionFeedback>(null);
  const [event, setEvent] = useState(0);
  useAnnounce(feedback === null ? null : t(`results.action.${feedback}`), event);
  const report = (next: ActionFeedback) => {
    setFeedback(next);
    setEvent((n) => n + 1);
  };
  return { feedback, report };
}

/** Copies the pickup and destination text to the clipboard. Nothing is logged. */
export function useTripCopy(trip: TripParams): {
  feedback: ActionFeedback;
  report: (next: ActionFeedback) => void;
  copy: () => Promise<void>;
} {
  const { i18n } = useLocale();
  const { feedback, report } = useActionFeedback();
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(tripClipboardText(trip, i18n));
      report('copied');
    } catch {
      report('copyFailed');
    }
  };
  return { feedback, report, copy };
}
