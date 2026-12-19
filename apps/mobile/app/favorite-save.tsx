import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { FavoriteLabel } from '@fahr24/contracts';
import { liveRegion, useAnnounce } from '../src/a11y/announce';
import { useLocale } from '../src/i18n/LocaleProvider';
import { parseFillParams, type FillTarget } from '../src/favorites/fillParams';
import { useFavorites } from '../src/favorites/useFavorites';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

const LABELS: FavoriteLabel[] = ['HOME', 'WORK', 'SAVED'];
const TARGETS: FillTarget[] = ['pickup', 'destination'];
const first = (value: string | string[] | undefined): string =>
  (Array.isArray(value) ? value[0] : value) ?? '';

function Choice({
  text,
  selected,
  onPress,
}: {
  text: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionActive]}
    >
      <Text style={styles.optionText}>{text}</Text>
    </Pressable>
  );
}

/** Saves one end of the compared trip (coordinates arrive as route params) as a favorite. */
export default function SaveFavoriteScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { state, controller } = useFavorites();
  const [point, setPoint] = useState<FillTarget>('destination');
  const [label, setLabel] = useState<FavoriteLabel>('SAVED');
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const [saveAttempts, setSaveAttempts] = useState(0);
  useAnnounce(message, saveAttempts);

  if (state.status === 'guest') {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>{t('favorites.guest')}</Text>
        <Link accessibilityRole="link" href="/sign-in" style={styles.link}>
          {t('favorites.signIn')}
        </Link>
      </View>
    );
  }

  const coordinates = (target: FillTarget) =>
    parseFillParams({
      fillTarget: target,
      fillLat: first(params[target === 'pickup' ? 'pickupLat' : 'destLat']),
      fillLng: first(params[target === 'pickup' ? 'pickupLng' : 'destLng']),
    })?.coordinates ?? null;
  const chosen = coordinates(point);
  const canSave = chosen !== null && name.trim() !== '';

  const save = async () => {
    if (!chosen) return;
    const outcome = await controller.save({ label, displayName: name.trim(), coordinates: chosen });
    if (outcome.status === 'saved') router.back();
    else if (outcome.status === 'error') {
      setMessage(t(`favorites.errors.${outcome.kind}`));
      setSaveAttempts((n) => n + 1);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('favorites.save.point')}</Text>
      <View style={styles.row}>
        {TARGETS.map((target) => (
          <Choice
            key={target}
            text={t(`favorites.save.${target}`)}
            selected={point === target}
            onPress={() => setPoint(target)}
          />
        ))}
      </View>
      <Text style={styles.label}>{t('favorites.save.label')}</Text>
      <View style={styles.row}>
        {LABELS.map((value) => (
          <Choice
            key={value}
            text={t(`favorites.labels.${value}`)}
            selected={label === value}
            onPress={() => setLabel(value)}
          />
        ))}
      </View>
      <Text style={styles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {t('favorites.save.name')}
      </Text>
      <TextInput
        accessibilityLabel={t('favorites.save.name')}
        value={name}
        onChangeText={setName}
        maxLength={200}
        style={styles.input}
      />
      {message && (
        <Text accessibilityRole="alert" {...liveRegion} style={styles.error}>
          {message}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('favorites.save.submit')}
        accessibilityState={{ disabled: !canSave }}
        disabled={!canSave}
        onPress={() => void save()}
        style={[styles.submit, !canSave && styles.disabled]}
      >
        <Text style={styles.submitText}>{t('favorites.save.submit')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  body: { fontSize: typography.body, color: colors.text },
  label: { fontSize: typography.caption, color: colors.textMuted },
  link: { ...touch.link, fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
  input: {
    ...touch.target,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: typography.body,
    color: colors.text,
  },
  option: {
    ...touch.target,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: typography.body, color: colors.text },
  submit: {
    ...touch.target,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  disabled: { opacity: 0.5 },
  submitText: { fontSize: typography.body, fontWeight: '700', color: colors.onPrimary },
});
