import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/auth/AuthProvider';
import { LocaleProvider, useLocale } from '../src/i18n/LocaleProvider';
import { colors } from '../src/theme/tokens';

function Screens() {
  const { t } = useLocale();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: t('app.name') }} />
      <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
      <Stack.Screen name="search" options={{ title: t('search.title') }} />
      <Stack.Screen name="results" options={{ title: t('results.title') }} />
      <Stack.Screen name="offer" options={{ title: t('detail.title') }} />
      <Stack.Screen name="sign-in" options={{ title: t('auth.signInTitle') }} />
      <Stack.Screen name="account" options={{ title: t('auth.accountTitle') }} />
      <Stack.Screen name="connections" options={{ title: t('connections.title') }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <LocaleProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <Screens />
      </AuthProvider>
    </LocaleProvider>
  );
}
