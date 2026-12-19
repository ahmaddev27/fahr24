import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { announceOnIos } from './announcePolicy';

/** Props for a container whose text changes should be read out on Android. */
export const liveRegion = { accessibilityLiveRegion: 'polite' } as const;

/** Announces `message` whenever it changes (iOS). Pair with `liveRegion` for Android. */
export function useAnnounce(message: string | null): void {
  useEffect(() => {
    announceOnIos(Platform.OS, message, (text) => AccessibilityInfo.announceForAccessibility(text));
  }, [message]);
}
