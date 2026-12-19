import { Link } from 'expo-router';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { liveRegion, useAnnounce } from '../src/a11y/announce';
import { getConnectionsClient } from '../src/api/connections';
import { useAccessTokenGetter, useAuth } from '../src/auth/AuthProvider';
import { ConnectionsController } from '../src/connections/connectionsController';
import { expoAuthorizationBrowser } from '../src/connections/expoAuthorizationBrowser';
import { buildProviderRows, type ProviderRow } from '../src/connections/presentation';
import { useLocale } from '../src/i18n/LocaleProvider';
import { InlineError, StateView } from '../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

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
  useAnnounce(state.status === 'loading' ? t('connections.loading') : null);

  if (state.status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator accessibilityLabel={t('connections.loading')} {...liveRegion} />
      </View>
    );
  }
  if (state.status === 'guest') {
    return (
      <View style={styles.container}>
        <Text style={styles.body}>{t('connections.guest')}</Text>
        <Link accessibilityRole="link" href="/sign-in" style={styles.link}>
          {t('connections.openSignIn')}
        </Link>
      </View>
    );
  }
  if (state.status === 'error') {
    return <StateView type="error" kind={state.kind} onRetry={() => void controller.load()} />;
  }

  const rows = buildProviderRows(state.connections, state.unavailable);
  return (
    <View style={styles.container}>
      <Text style={styles.body}>{t('connections.intro')}</Text>
      {state.error && <InlineError kind={state.error} />}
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
      <Text style={styles.footer}>{t('connections.footer')}</Text>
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
    <View style={styles.card}>
      <View style={styles.nameRow}>
        <Text accessibilityRole="header" style={styles.name}>
          {t(`connections.providers.${row.provider}`)}
        </Text>
        {disabled && <Text style={styles.badge}>{t('connections.unavailable')}</Text>}
      </View>
      {disabled && (
        <Text style={styles.reason}>{t(`connections.disabledReason.${row.provider}`)}</Text>
      )}
      {connected && <Text style={styles.status}>{t('connections.connected')}</Text>}
      {!disabled && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(
            connected ? 'connections.disconnectLabel' : 'connections.connectLabel',
            {
              provider: t(`connections.providers.${row.provider}`),
            },
          )}
          accessibilityState={{ disabled: locked, busy }}
          disabled={locked}
          onPress={connected ? onDisconnect : onConnect}
          style={[styles.button, locked && styles.buttonLocked]}
        >
          {busy ? (
            <ActivityIndicator accessibilityLabel={t('connections.loading')} />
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
  link: { ...touch.link, fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badge: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.text,
    backgroundColor: colors.background,
    borderRadius: 999,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    overflow: 'hidden',
  },
  footer: { fontSize: typography.caption, color: colors.textMuted },
  name: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  reason: { fontSize: typography.caption, color: colors.textMuted },
  status: { fontSize: typography.caption, color: colors.text },
  button: {
    ...touch.target,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  buttonLocked: { opacity: 0.5 },
  buttonText: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
});
