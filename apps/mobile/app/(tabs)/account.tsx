import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAnnounce } from '../../src/a11y/announce';
import { exportAnnouncementKey, type ExportState } from '../../src/account/dataExport';
import { useDataExport } from '../../src/account/useDataExport';
import { useAuth } from '../../src/auth/AuthProvider';
import { useLocale } from '../../src/i18n/LocaleProvider';
import { TabScreen } from '../../src/navigation/TabScreen';
import { InlineError } from '../../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../../src/theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

function Heading() {
  const { t } = useLocale();
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {t('auth.accountTitle')}
    </Text>
  );
}

function Notice() {
  const { t } = useLocale();
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{t('account.privacy')}</Text>
      <Text style={styles.noticeSmall}>{t('account.legalPending')}</Text>
    </View>
  );
}

function Row(props: {
  icon: IconName;
  title: string;
  caption?: string;
  hint?: string;
  busy?: boolean;
  onPress: () => void;
  last?: boolean;
  noChevron?: boolean;
}) {
  const { icon, title, caption, hint, busy, onPress, last, noChevron } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ busy: busy ?? false, disabled: busy ?? false }}
      disabled={busy}
      onPress={onPress}
      style={[styles.row, !last && styles.rowDivider]}
    >
      <Ionicons name={icon} size={20} color={colors.text} />
      <View style={styles.rowTexts}>
        <Text style={styles.rowTitle}>{title}</Text>
        {caption ? <Text style={styles.rowCaption}>{caption}</Text> : null}
      </View>
      {!noChevron && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

function NavRows({ last }: { last?: boolean }) {
  const { t } = useLocale();
  const router = useRouter();
  return (
    <>
      <Row
        icon="link-outline"
        title={t('connections.title')}
        onPress={() => router.push('/connections')}
      />
      <Row
        icon="settings-outline"
        title={t('account.settings')}
        hint={t('account.settingsHint')}
        onPress={() => router.push('/settings')}
        last={last}
      />
    </>
  );
}

function exportCaption(state: ExportState, t: (key: string) => string): string {
  if (state.status === 'busy') return t('account.export.busy');
  if (state.status === 'shared') return t('account.export.done');
  return t('account.export.caption');
}

function SignedIn({ userId, error }: { userId: string; error: string | null }) {
  const { t } = useLocale();
  const { controller } = useAuth();
  const { state, attempts, start } = useDataExport();
  const key = exportAnnouncementKey(state);
  useAnnounce(key ? t(key) : null, attempts);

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
    <>
      <View style={styles.profile}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Ionicons name="person-circle-outline" size={40} color={colors.text} />
        </View>
        <View style={styles.rowTexts}>
          <Text style={styles.rowTitle}>{t('auth.signedInAs')}</Text>
          <Text style={styles.rowCaption}>{`${t('auth.userId')}: ${userId}`}</Text>
        </View>
      </View>
      {error && <InlineError kind={error} />}
      <View style={styles.list}>
        <NavRows />
        <Row
          icon="download-outline"
          title={t('account.export.title')}
          caption={exportCaption(state, t)}
          busy={state.status === 'busy'}
          onPress={() => void start()}
          last
          noChevron
        />
      </View>
      {state.status === 'error' && <InlineError kind={state.kind} onRetry={() => void start()} />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('auth.signOut')}
        onPress={() => void controller.signOut()}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{t('auth.signOut')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('auth.deleteAccount')}
        accessibilityHint={t('auth.deleteMessage')}
        onPress={confirmDelete}
        style={[styles.button, styles.dangerButton]}
      >
        <Text style={styles.destructive}>{t('auth.deleteAccount')}</Text>
      </Pressable>
    </>
  );
}

export default function AccountScreen() {
  const { t } = useLocale();
  const { state } = useAuth();
  return (
    <TabScreen>
      <Heading />
      {state.status === 'signedIn' ? (
        <SignedIn userId={state.userId} error={state.error} />
      ) : (
        <>
          <Text style={styles.body}>{t('auth.signInIntro')}</Text>
          <Link accessibilityRole="link" href="/sign-in" style={styles.primaryLink}>
            {t('auth.openSignIn')}
          </Link>
          <View style={styles.list}>
            <NavRows last />
          </View>
        </>
      )}
      <Notice />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  body: { fontSize: typography.body, color: colors.textMuted },
  primaryLink: {
    ...touch.target,
    textAlign: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md + 2,
    backgroundColor: colors.primary,
    color: colors.onPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    overflow: 'hidden',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  list: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    ...touch.target,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTexts: { flex: 1, gap: 2 },
  rowTitle: { fontSize: typography.body, fontWeight: '600', color: colors.text },
  rowCaption: { fontSize: typography.caption, color: colors.textMuted },
  button: {
    ...touch.target,
    minHeight: 50,
    borderRadius: radius.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  dangerButton: { backgroundColor: colors.errorBackground },
  buttonText: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  destructive: { fontSize: typography.body, fontWeight: '700', color: colors.error },
  notice: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  noticeText: { fontSize: typography.caption, color: colors.text },
  noticeSmall: { fontSize: typography.caption, color: colors.textMuted },
});
