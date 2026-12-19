import { useEffect, useMemo } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { createAnnouncer } from './announcePolicy';

/** Props for a container whose text changes should be read out on Android. */
export const liveRegion = { accessibilityLiveRegion: 'polite' } as const;

/**
 * Announces `message` on iOS when it or `nonce` changes. Bump `nonce` once per event so a
 * repeated identical message (second Copy press, same invalid search) is spoken again.
 * Pair with `liveRegion` for Android.
 */
export function useAnnounce(message: string | null, nonce = 0): void {
  const announcer = useMemo(
    () => createAnnouncer(Platform.OS, (text) => AccessibilityInfo.announceForAccessibility(text)),
    [],
  );
  useEffect(() => announcer.announce(message, nonce), [announcer, message, nonce]);
}
