import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { liveRegion } from '../a11y/announce';
import { getPlacesClient, type PlacesClient } from '../api/places';
import { useLocale } from '../i18n/LocaleProvider';
import { InlineError } from '../states/StateView';
import { colors, radius, spacing, typography, touch } from '../theme/tokens';
import { AutocompleteController, type SelectedPlace } from './autocompleteController';

export interface AddressAutocompleteFieldProps {
  label: string;
  /** Spoken name of the input; defaults to `label` (pass a longer one when labels repeat). */
  accessibilityLabel?: string;
  onSelect: (place: SelectedPlace) => void;
  onClear?: () => void;
  client?: PlacesClient;
  /** A resolved place to show in the field; applied whenever the object identity changes. */
  prefill?: SelectedPlace | null;
}

export function AddressAutocompleteField({
  label,
  accessibilityLabel,
  onSelect,
  onClear,
  client,
  prefill,
}: AddressAutocompleteFieldProps) {
  const { t } = useLocale();
  const callbacks = useRef({ onSelect, onClear });
  callbacks.current = { onSelect, onClear };
  const controller = useMemo(
    () =>
      new AutocompleteController({
        client: client ?? getPlacesClient(),
        onSelect: (place) => callbacks.current.onSelect(place),
        onClear: () => callbacks.current.onClear?.(),
      }),
    [client],
  );
  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => {
    if (prefill) controller.prefill(prefill);
  }, [controller, prefill]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  return (
    <View style={styles.field}>
      <Text style={styles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={accessibilityLabel ?? label}
        placeholder={t('search.address.placeholder')}
        value={state.query}
        onChangeText={(text) => controller.setQuery(text)}
        autoCorrect={false}
        style={[styles.input, state.status === 'error' && styles.inputInvalid]}
      />
      {(state.status === 'loading' || state.resolving) && (
        <ActivityIndicator accessibilityLabel={t('search.address.loading')} />
      )}
      {state.status === 'empty' && (
        <Text {...liveRegion} style={styles.muted}>
          {t('search.address.empty')}
        </Text>
      )}
      {state.status === 'error' && (
        <InlineError kind={state.errorKind ?? 'server'} onRetry={() => void controller.retry()} />
      )}
      {state.selected && (
        <Text {...liveRegion} style={styles.muted}>
          {t('search.address.selected')}
        </Text>
      )}
      {state.predictions.map((prediction) => (
        <Pressable
          key={prediction.placeId}
          accessibilityRole="button"
          accessibilityLabel={prediction.description}
          onPress={() => void controller.select(prediction)}
          style={styles.prediction}
        >
          <Text style={styles.predictionText}>{prediction.description}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: typography.caption, color: colors.textMuted },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: typography.body,
    color: colors.text,
  },
  inputInvalid: { borderColor: colors.error },
  muted: { fontSize: typography.caption, color: colors.textMuted },
  error: { fontSize: typography.caption, color: colors.error },
  prediction: {
    ...touch.target,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  predictionText: { fontSize: typography.body, color: colors.text },
});
