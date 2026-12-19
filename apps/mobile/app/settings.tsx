import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getApiBaseUrl } from '../src/config/env';
import { LOCALES } from '../src/i18n/messages';
import { useLocale } from '../src/i18n/LocaleProvider';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

export default function SettingsScreen() {
  const { t, locale, setLocale } = useLocale();
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.label}>
        {t('settings.language')}
      </Text>
      <View style={styles.row}>
        {LOCALES.map((code) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityLabel={t(`languages.${code}`)}
            accessibilityState={{ selected: code === locale }}
            onPress={() => setLocale(code)}
            style={[styles.option, code === locale && styles.optionActive]}
          >
            <Text style={styles.optionText}>{t(`languages.${code}`)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>{t('settings.apiUrl')}</Text>
      <Text style={styles.value}>{getApiBaseUrl()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  label: { fontSize: typography.caption, color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.sm },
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
  value: { fontSize: typography.body, color: colors.text },
});
