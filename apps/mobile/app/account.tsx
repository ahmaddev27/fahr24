import { Link } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthProvider';
import { useLocale } from '../src/i18n/LocaleProvider';
import { InlineError } from '../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

export default function AccountScreen() {
  const { t } = useLocale();
  const { state, controller } = useAuth();

  if (state.status !== 'signedIn') {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>{t('auth.guest')}</Text>
        <Link accessibilityRole="link" href="/sign-in" style={styles.link}>
          {t('auth.openSignIn')}
        </Link>
      </View>
    );
  }

  const confirmDelete = () =>
    Alert.alert(t('auth.deleteTitle'), t('auth.deleteMessage'), [
      { text: t('auth.cancel'), style: 'cancel' },
      {
        text: t('auth.deleteConfirm'),
        style: 'destructive',
        onPress: () => void controller.deleteAccount(),
      },
    ]);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('auth.signedInAs')}
      </Text>
      <Text style={styles.label}>{t('auth.userId')}</Text>
      <Text style={styles.body}>{state.userId}</Text>
      {state.error && <InlineError kind={state.error} />}
      <Pressable
        accessibilityRole="button"
        onPress={() => void controller.signOut()}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{t('auth.signOut')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('auth.deleteMessage')}
        onPress={confirmDelete}
        style={styles.button}
      >
        <Text style={styles.destructive}>{t('auth.deleteAccount')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  label: { fontSize: typography.caption, color: colors.textMuted },
  body: { fontSize: typography.body, color: colors.text },
  link: { ...touch.link, fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
  button: {
    ...touch.target,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  buttonText: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
  destructive: { fontSize: typography.body, color: colors.error, fontWeight: '600' },
});
