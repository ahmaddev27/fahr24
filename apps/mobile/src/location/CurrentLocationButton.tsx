import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Coordinates } from '@fahr24/contracts';
import { useLocale } from '../i18n/LocaleProvider';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { expoLocationProvider } from './expoLocationProvider';
import { LocationController, type LocationProvider } from './locationController';

export interface CurrentLocationButtonProps {
  onLocation: (coordinates: Coordinates) => void;
  provider?: LocationProvider;
}

export function CurrentLocationButton({ onLocation, provider }: CurrentLocationButtonProps) {
  const { t } = useLocale();
  const callback = useRef(onLocation);
  callback.current = onLocation;
  const controller = useMemo(
    () =>
      new LocationController({
        provider: provider ?? expoLocationProvider,
        onLocation: (coordinates) => callback.current(coordinates),
      }),
    [provider],
  );
  useEffect(() => () => controller.dispose(), [controller]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        disabled={state.status === 'requesting'}
        onPress={() => void controller.request()}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{t('search.location.use')}</Text>
      </Pressable>
      {state.status === 'idle' && (
        <Text style={styles.muted}>{t('search.location.rationale')}</Text>
      )}
      {state.status === 'requesting' && <ActivityIndicator />}
      {state.status === 'granted' && (
        <Text style={styles.muted}>{t('search.location.granted')}</Text>
      )}
      {state.status === 'denied' && (
        <Text style={styles.warning}>{t('search.location.denied')}</Text>
      )}
      {state.status === 'error' && <Text style={styles.warning}>{t('search.location.error')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  button: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonText: { fontSize: typography.body, color: colors.text },
  muted: { fontSize: typography.caption, color: colors.textMuted },
  warning: { fontSize: typography.caption, color: colors.error },
});
