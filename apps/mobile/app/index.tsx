import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useLocale } from '../src/i18n/LocaleProvider';
import { colors, spacing, typography, touch } from '../src/theme/tokens';

export default function HomeScreen() {
  const { t } = useLocale();
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('home.title')}
      </Text>
      <Text style={styles.body}>{t('app.tagline')}</Text>
      <Text style={styles.body}>{t('home.intro')}</Text>
      <Link accessibilityRole="link" href="/search" style={styles.link}>
        {t('home.openSearch')}
      </Link>
      <Link accessibilityRole="link" href="/favorites" style={styles.link}>
        {t('favorites.open')}
      </Link>
      <Link accessibilityRole="link" href="/account" style={styles.link}>
        {t('auth.openAccount')}
      </Link>
      <Link accessibilityRole="link" href="/connections" style={styles.link}>
        {t('connections.openConnections')}
      </Link>
      <Link accessibilityRole="link" href="/settings" style={styles.link}>
        {t('home.openSettings')}
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  body: { fontSize: typography.body, color: colors.textMuted },
  link: { ...touch.link, fontSize: typography.body, color: colors.text, fontWeight: '600' },
});
