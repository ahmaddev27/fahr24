import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthProvider';
import { isAppleSignInAvailable } from '../src/auth/expoSocialSignIn';
import type { SocialProvider } from '../src/auth/ports';
import { useLocale } from '../src/i18n/LocaleProvider';
import { InlineError } from '../src/states/StateView';
import { colors, radius, spacing, typography } from '../src/theme/tokens';

function SignInButton({ provider, disabled }: { provider: SocialProvider; disabled: boolean }) {
  const { t } = useLocale();
  const { controller } = useAuth();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => void controller.signIn(provider)}
      style={[styles.button, disabled && styles.disabled]}
    >
      <Text style={styles.buttonText}>{t(`auth.${provider}`)}</Text>
    </Pressable>
  );
}

export default function SignInScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const { state } = useAuth();
  const [appleAvailable, setAppleAvailable] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'ios') void isAppleSignInAvailable().then(setAppleAvailable);
  }, []);
  useEffect(() => {
    if (state.status === 'signedIn') router.replace('/account');
  }, [state.status, router]);
  const busy = state.status === 'signingIn';

  return (
    <View style={styles.container}>
      <Text style={styles.body}>{t('auth.signInIntro')}</Text>
      {appleAvailable && <SignInButton provider="apple" disabled={busy} />}
      <SignInButton provider="google" disabled={busy} />
      {busy && <ActivityIndicator accessibilityLabel={t('auth.signingIn')} />}
      {state.status === 'error' && <InlineError kind={state.kind} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  body: { fontSize: typography.body, color: colors.textMuted },
  button: {
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  disabled: { opacity: 0.5 },
  buttonText: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
});
