type Speak = (message: string) => void;

/**
 * Android reads changes through accessibilityLiveRegion; iOS has no live regions,
 * so it needs an explicit announcement.
 */
export function announceOnIos(platform: string, message: string | null, speak: Speak): void {
  if (platform !== 'ios' || !message) return;
  speak(message);
}
