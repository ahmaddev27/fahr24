type Speak = (message: string) => void;

/**
 * Android reads changes through accessibilityLiveRegion; iOS has no live regions,
 * so it needs an explicit announcement.
 */
export function announceOnIos(platform: string, message: string | null, speak: Speak): void {
  if (platform !== 'ios' || !message) return;
  speak(message);
}

export interface Announcer {
  /** `nonce` identifies one occurrence: the same message with a new nonce is spoken again. */
  announce(message: string | null, nonce?: number): void;
}

export function createAnnouncer(platform: string, speak: Speak): Announcer {
  let last: string | null = null;
  return {
    announce(message, nonce = 0) {
      if (!message) {
        last = null;
        return;
      }
      const key = `${nonce}|${message}`;
      if (key === last) return;
      last = key;
      announceOnIos(platform, message, speak);
    },
  };
}
