import { Pressable, StyleSheet, Text, View } from 'react-native';
import { liveRegion, useAnnounce } from '../a11y/announce';
import { useLocale } from '../i18n/LocaleProvider';
import { colors, radius, spacing, typography, touch } from '../theme/tokens';
import { describeErrorState, retryAction } from './errorState';

export type StateViewProps =
  | { type: 'empty'; message: string; action?: { label: string; onPress: () => void } }
  | { type: 'error'; kind: string; onRetry?: () => void };

/** One screen-level state (empty or error) shared by every screen that loads remote data. */
export function StateView(props: StateViewProps) {
  const { t } = useLocale();
  useAnnounce(
    props.type === 'error' ? t(`states.${describeErrorState(props.kind).variant}.message`) : null,
  );
  if (props.type === 'empty') {
    return (
      <View style={styles.container}>
        <Text {...liveRegion} style={styles.message}>
          {props.message}
        </Text>
        {props.action && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={props.action.label}
            onPress={props.action.onPress}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{props.action.label}</Text>
          </Pressable>
        )}
      </View>
    );
  }
  const { variant } = describeErrorState(props.kind);
  const retry = retryAction(props.kind, props.onRetry);
  return (
    <View style={styles.container}>
      <View accessible accessibilityRole="alert" {...liveRegion} style={styles.text}>
        <Text accessibilityRole="header" style={styles.title}>
          {t(`states.${variant}.title`)}
        </Text>
        <Text style={styles.message}>{t(`states.${variant}.message`)}</Text>
      </View>
      {retry && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('states.retry')}
          accessibilityHint={t('states.retryHint')}
          onPress={retry}
          style={styles.button}
        >
          <Text style={styles.buttonText}>{t('states.retry')}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Compact variant for inline fields; same mapping, no raw text. */
export function InlineError({ kind, onRetry }: { kind: string; onRetry?: () => void }) {
  const { t } = useLocale();
  const { variant } = describeErrorState(kind);
  const retry = retryAction(kind, onRetry);
  return (
    <View style={styles.inline}>
      <Text accessibilityRole="alert" {...liveRegion} style={styles.inlineText}>
        {t(`states.${variant}.message`)}
      </Text>
      {retry && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('states.retry')}
          onPress={retry}
          style={styles.inlineButton}
        >
          <Text style={styles.inlineRetry}>{t('states.retry')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md, justifyContent: 'center' },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  message: { fontSize: typography.body, color: colors.textMuted },
  button: {
    ...touch.target,
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  buttonText: { fontSize: typography.body, fontWeight: '600', color: colors.onPrimary },
  inlineButton: { ...touch.target },
  text: { gap: spacing.md },
  inline: { gap: spacing.xs },
  inlineText: { fontSize: typography.caption, color: colors.error },
  inlineRetry: { fontSize: typography.caption, fontWeight: '700', color: colors.text },
});
