import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { liveRegion } from '../src/a11y/announce';
import { useLocale } from '../src/i18n/LocaleProvider';
import {
  describeOfferDetail,
  type BreakdownRow,
  type OfferDetailView,
} from '../src/search/offerDetail';
import { resolveOffer } from '../src/search/offerParam';
import { hasTripCoordinates, parseTripParams, type TripParams } from '../src/search/routeSummary';
import { useTripCopy, type ActionFeedback } from '../src/search/useTripCopy';
import { StateView } from '../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

function LinkButton({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void Linking.openURL(url)}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

function FactorList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      {items.map((item) => (
        <View key={item} style={styles.bullet}>
          <Text style={styles.row} accessibilityElementsHidden importantForAccessibility="no">
            •
          </Text>
          <Text style={[styles.row, styles.bulletText]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function BreakdownList({ title, rows }: { title: string; rows: BreakdownRow[] }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      {rows.map((item) => (
        <View key={item.label} accessible accessibilityLabel={item.text} style={styles.amountRow}>
          <Text style={[styles.row, styles.bulletText]}>{item.label}</Text>
          <Text style={styles.fieldValue}>{item.amount}</Text>
        </View>
      ))}
    </View>
  );
}

function Header({ view }: { view: OfferDetailView }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        {view.provider}
      </Text>
      {view.subtitle !== null && <Text style={styles.muted}>{view.subtitle}</Text>}
      <Text style={styles.price}>{view.price}</Text>
      {view.fareKind !== null && <Text style={styles.badge}>{view.fareKind}</Text>}
      {view.explanation !== null && <Text style={styles.row}>{view.explanation}</Text>}
    </View>
  );
}

function TariffSource({ view }: { view: OfferDetailView }) {
  const { t } = useLocale();
  if (!view.tariff) return null;
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        {t('detail.tariffTitle')}
      </Text>
      <Text style={styles.row}>
        {t('detail.validFrom')}: {view.tariff.validFrom}
      </Text>
      {view.tariff.validTo !== null && (
        <Text style={styles.row}>
          {t('detail.validTo')}: {view.tariff.validTo}
        </Text>
      )}
      {view.tariff.sourceUrl !== null && (
        <LinkButton label={t('detail.sourceLink')} url={view.tariff.sourceUrl} />
      )}
    </View>
  );
}

function Provenance({ view }: { view: OfferDetailView }) {
  const { t } = useLocale();
  const fields: [string, string][] = [
    [t('results.pickupEta'), view.eta],
    [t('results.availabilityLabel'), view.availabilityValue],
    [t('results.sourceLabel'), view.source],
    [t('results.retrievedAtLabel'), view.retrievedAt],
  ];
  return (
    <View style={[styles.section, styles.fields]}>
      {fields.map(([label, value]) => (
        <View key={label} style={styles.field}>
          <Text style={styles.muted}>{label}</Text>
          <Text style={styles.fieldValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function Footer({ trip }: { trip: TripParams }) {
  const { t } = useLocale();
  const { feedback, copy } = useTripCopy(trip);
  return (
    <View style={styles.footer}>
      {feedback !== null && <CopyFeedback feedback={feedback} />}
      <View style={styles.footerButtons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('results.action.copy')}
          accessibilityHint={t('results.action.copyLabel')}
          onPress={() => void copy()}
          style={styles.copyButton}
        >
          <Ionicons
            name="copy-outline"
            size={20}
            color={colors.onPrimary}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
          <Text style={styles.copyText}>{t('results.action.copy')}</Text>
        </Pressable>
        <Link
          accessibilityRole="link"
          accessibilityLabel={t('favorites.saveFromResults')}
          accessibilityHint={t('detail.favoriteHint')}
          href={{ pathname: '/favorite-save', params: { ...trip } }}
          style={styles.favoriteButton}
        >
          <Ionicons
            name="star-outline"
            size={24}
            color={colors.text}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Link>
      </View>
    </View>
  );
}

function CopyFeedback({ feedback }: { feedback: NonNullable<ActionFeedback> }) {
  const { t } = useLocale();
  return (
    <Text accessibilityRole="alert" {...liveRegion} style={styles.muted}>
      {t(`results.action.${feedback}`)}
    </Text>
  );
}

export default function OfferScreen() {
  const { t, locale, i18n } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams();
  const quote = resolveOffer(params.id, params.requestId);
  if (!quote) {
    return (
      <StateView
        type="empty"
        message={t('detail.invalid')}
        action={{ label: t('detail.backToSearch'), onPress: () => router.replace('/') }}
      />
    );
  }

  const view = describeOfferDetail(quote, locale, i18n);
  const trip = parseTripParams(params);
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <Header view={view} />
        {view.breakdown !== null ? (
          <BreakdownList title={t('detail.breakdownTitle')} rows={view.breakdown} />
        ) : (
          <FactorList title={t('detail.includedTitle')} items={view.includedFactors} />
        )}
        <FactorList title={t('detail.excludedTitle')} items={view.excludedFactors} />
        {view.disclaimer !== null && <Text style={styles.muted}>{view.disclaimer}</Text>}
        <TariffSource view={view} />
        {view.link !== null && <LinkButton label={t('detail.openProvider')} url={view.link} />}
        <Provenance view={view} />
      </ScrollView>
      {hasTripCoordinates(trip) && <Footer trip={trip} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, gap: spacing.md },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.xs,
  },
  title: { fontSize: typography.heading, fontWeight: '800', color: colors.text },
  heading: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  price: { fontSize: typography.price, fontWeight: '800', color: colors.text },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.warningBackground,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.text,
    overflow: 'hidden',
  },
  row: { fontSize: typography.caption, color: colors.text },
  muted: { fontSize: typography.caption, color: colors.textMuted },
  fields: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm, columnGap: spacing.md },
  field: { width: '47%', gap: 2 },
  fieldValue: { fontSize: typography.caption, fontWeight: '600', color: colors.text },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletText: { flex: 1 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  link: {
    ...touch.link,
    fontSize: typography.body,
    color: colors.link,
    textDecorationLine: 'underline',
  },
  footer: {
    gap: spacing.xs,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  footerButtons: { flexDirection: 'row', gap: spacing.sm },
  copyButton: {
    ...touch.target,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
  },
  copyText: { fontSize: typography.body, fontWeight: '800', color: colors.onPrimary },
  favoriteButton: {
    ...touch.target,
    minWidth: touch.minSize,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
});
