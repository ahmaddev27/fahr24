import { Ionicons } from '@expo/vector-icons';
import type { Quote } from '@fahr24/contracts';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { liveRegion } from '../a11y/announce';
import { useLocale } from '../i18n/LocaleProvider';
import { colors, radius, spacing, typography, touch } from '../theme/tokens';
import { providerDisplayName } from './providerNames';
import { launchPlan, openFirstAvailable, type LaunchPlatform } from './providerLaunch';
import type { TripParams } from './routeSummary';
import { useTripCopy } from './useTripCopy';

function currentPlatform(): LaunchPlatform {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
}

/** Open-provider and copy buttons for one quote. Thin: ordering lives in providerLaunch. */
export function QuoteActions({ quote, trip }: { quote: Quote; trip: TripParams }) {
  const { t, i18n } = useLocale();
  const { feedback, report, copy } = useTripCopy(trip);
  const plan = launchPlan(quote, currentPlatform());
  if (plan.length === 0) return null;

  const open = async () => {
    const opened = await openFirstAvailable(plan, (url) => Linking.openURL(url));
    report(opened ? null : 'openFailed');
  };

  return (
    <View style={styles.actions}>
      {quote.fare === null && <Text style={styles.note}>{t('results.action.noPrice')}</Text>}
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t('results.action.openLabel', {
            provider: providerDisplayName(quote.providerId),
          })}
          onPress={() => void open()}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>{t('results.action.open')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('results.action.copy')}
          accessibilityHint={t('results.action.copyLabel')}
          onPress={() => void copy()}
          style={styles.iconButton}
        >
          <Ionicons
            name="copy-outline"
            size={20}
            color={colors.text}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Pressable>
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
  buttons: { flexDirection: 'row', gap: spacing.sm },
  primary: {
    ...touch.target,
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  primaryText: { fontSize: typography.body, fontWeight: '700', color: colors.onPrimary },
  iconButton: {
    ...touch.target,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
  },
  note: { fontSize: typography.caption, color: colors.textMuted },
});
