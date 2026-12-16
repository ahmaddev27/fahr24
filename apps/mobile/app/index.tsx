import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useLocale } from '../src/i18n/LocaleProvider';
import { colors, spacing, typography } from '../src/theme/tokens';

export default function HomeScreen() {
  const { t } = useLocale();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('home.title')}</Text>
      <Text style={styles.body}>{t('app.tagline')}</Text>
      <Text style={styles.body}>{t('home.intro')}</Text>
      <Link href="/search" style={styles.link}>
        {t('home.openSearch')}
      </Link>
      <Link href="/favorites" style={styles.link}>
        {t('favorites.open')}
      </Link>
      <Link href="/account" style={styles.link}>
        {t('auth.openAccount')}
      </Link>
      <Link href="/connections" style={styles.link}>
        {t('connections.openConnections')}
      </Link>
      <Link href="/settings" style={styles.link}>
        {t('home.openSettings')}
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  body: { fontSize: typography.body, color: colors.textMuted },
  link: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
});
