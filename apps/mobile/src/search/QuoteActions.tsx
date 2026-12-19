import type { Quote } from '@fahr24/contracts';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { liveRegion, useAnnounce } from '../a11y/announce';
import { useLocale } from '../i18n/LocaleProvider';
import { colors, radius, spacing, typography, touch } from '../theme/tokens';
import { launchPlan, openFirstAvailable, type LaunchPlatform } from './providerLaunch';
import { tripClipboardText, type TripParams } from './routeSummary';

type Feedback = 'copied' | 'copyFailed' | 'openFailed' | null;

function currentPlatform(): LaunchPlatform {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
}

function ActionButton({
  label,
  hint,
  onPress,
}: {
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      onPress={onPress}
      style={styles.button}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

/** Open-provider and copy buttons for one quote. Thin: ordering lives in providerLaunch. */
export function QuoteActions({ quote, trip }: { quote: Quote; trip: TripParams }) {
  const { t, i18n } = useLocale();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [event, setEvent] = useState(0);
  useAnnounce(feedback === null ? null : t(`results.action.${feedback}`), event);
  const report = (next: Feedback) => {
    setFeedback(next);
    setEvent((n) => n + 1);
  };
  const plan = launchPlan(quote, currentPlatform());
  if (plan.length === 0) return null;

  const open = async () => {
    const opened = await openFirstAvailable(plan, (url) => Linking.openURL(url));
    report(opened ? null : 'openFailed');
  };
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(tripClipboardText(trip, i18n));
      report('copied');
    } catch {
      report('copyFailed');
    }
  };

  return (
    <View style={styles.actions}>
      {quote.fare === null && <Text style={styles.note}>{t('results.action.noPrice')}</Text>}
      <View style={styles.buttons}>
        <ActionButton
          label={t('results.action.open')}
          hint={i18n.t('results.action.openLabel', { provider: quote.productName })}
          onPress={() => void open()}
        />
        <ActionButton
          label={t('results.action.copy')}
          hint={t('results.action.copyLabel')}
          onPress={() => void copy()}
        />
      </View>
      {feedback !== null && (
        <Text accessibilityRole="alert" {...liveRegion} style={styles.note}>
          {t(`results.action.${feedback}`)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.xs, marginTop: spacing.xs },
  buttons: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  button: {
    ...touch.target,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  buttonText: { fontSize: typography.caption, fontWeight: '600', color: colors.link },
  note: { fontSize: typography.caption, color: colors.textMuted },
});
