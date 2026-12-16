import { Link } from 'expo-router';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { getConnectionsClient } from '../src/api/connections';
import { useAccessTokenGetter, useAuth } from '../src/auth/AuthProvider';
import { ConnectionsController } from '../src/connections/connectionsController';
import { expoAuthorizationBrowser } from '../src/connections/expoAuthorizationBrowser';
import { buildProviderRows, type ProviderRow } from '../src/connections/presentation';
import { useLocale } from '../src/i18n/LocaleProvider';
import { colors, radius, spacing, typography } from '../src/theme/tokens';

const REDIRECT_URI = 'fahr24://oauth/callback';

function useConnections(): ConnectionsController {
  const getAccessToken = useAccessTokenGetter();
  const { state: auth } = useAuth();
  const controller = useMemo(
    () =>
      new ConnectionsController({
        api: getConnectionsClient(getAccessToken),
        browser: expoAuthorizationBrowser,
        redirectUri: REDIRECT_URI,
      }),
    [getAccessToken],
  );
  useEffect(() => {
    void controller.load();
  }, [controller, auth.status]);
  return controller;
}

export default function ConnectionsScreen() {
  const { t } = useLocale();
  const controller = useConnections();
  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  if (state.status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator accessibilityLabel={t('connections.loading')} />
      </View>
    );
  }
  if (state.status === 'guest') {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>{t('connections.guest')}</Text>
        <Link href="/sign-in" style={styles.link}>
          {t('connections.openSignIn')}
        </Link>
      </View>
    );
  }
  if (state.status === 'error') {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{t(`connections.errors.${state.kind}`)}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void controller.load()}
          style={styles.button}
        >
          <Text style={styles.buttonText}>{t('connections.retry')}</Text>
        </Pressable>
      </View>
    );
  }

  const rows = buildProviderRows(state.connections, state.unavailable);
  return (
    <View style={styles.container}>
      <Text style={styles.body}>{t('connections.intro')}</Text>
      {state.error && <Text style={styles.error}>{t(`connections.errors.${state.error}`)}</Text>}
      {rows.map((row) => (
        <ProviderCard
          key={row.provider}
          row={row}
          busy={state.busy === row.provider}
          locked={state.busy !== null}
          onConnect={() => void controller.connect(row.provider)}
          onDisconnect={() => void controller.disconnect(row.provider)}
        />
      ))}
    </View>
  );
}

interface ProviderCardProps {
  row: ProviderRow;
  busy: boolean;
  locked: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

function ProviderCard({ row, busy, locked, onConnect, onDisconnect }: ProviderCardProps) {
  const { t } = useLocale();
  const disabled = row.status === 'disabled';
  const connected = row.status === 'connected';
  return (
    <View style={[styles.card, disabled && styles.cardDisabled]}>
      <Text style={styles.name}>{t(`connections.providers.${row.provider}`)}</Text>
      {disabled && (
        <Text style={styles.reason}>{t(`connections.disabledReason.${row.provider}`)}</Text>
      )}
      {connected && <Text style={styles.status}>{t('connections.connected')}</Text>}
      {!disabled && (
        <Pressable
          accessibilityRole="button"
          disabled={locked}
          onPress={connected ? onDisconnect : onConnect}
          style={[styles.button, locked && styles.buttonLocked]}
        >
          {busy ? (
            <ActivityIndicator />
          ) : (
            <Text style={styles.buttonText}>
              {connected ? t('connections.disconnect') : t('connections.connect')}
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  body: { fontSize: typography.body, color: colors.textMuted },
  link: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardDisabled: { opacity: 0.6 },
  name: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  reason: { fontSize: typography.caption, color: colors.textMuted },
  status: { fontSize: typography.caption, color: colors.text },
  button: {
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  buttonLocked: { opacity: 0.5 },
  buttonText: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
});
