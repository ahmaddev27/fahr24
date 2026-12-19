import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocale } from '../src/i18n/LocaleProvider';
import { describeOfferDetail, type OfferDetailView } from '../src/search/offerDetail';
import { resolveOffer } from '../src/search/offerParam';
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

function FareRange({ view }: { view: OfferDetailView }) {
  const { t } = useLocale();
  if (!view.fare) return null;
  return (
    <View style={styles.section}>
      {view.fareKind !== null && <Text style={styles.row}>{view.fareKind}</Text>}
      <Text style={styles.price}>
        {t('detail.fareMin')} {view.fare.min}
      </Text>
      <Text style={styles.price}>
        {t('detail.fareMax')} {view.fare.max}
      </Text>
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
      {view.tariff.sourceUrl !== null && (
        <LinkButton label={t('detail.sourceLink')} url={view.tariff.sourceUrl} />
      )}
    </View>
  );
}

export default function OfferScreen() {
  const { t, locale, i18n } = useLocale();
  const router = useRouter();
  const { id, requestId } = useLocalSearchParams<{ id?: string; requestId?: string }>();
  const quote = resolveOffer(id, requestId);
  if (!quote) {
    return (
      <StateView
        type="empty"
        message={t('detail.invalid')}
        action={{ label: t('detail.backToSearch'), onPress: () => router.replace('/search') }}
      />
    );
  }

  const view = describeOfferDetail(quote, locale, i18n);
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {view.provider}
      </Text>
      <Text style={styles.row}>{view.product}</Text>
      <FareRange view={view} />
      {view.explanation !== null && <Text style={styles.row}>{view.explanation}</Text>}
      <FactorList title={t('detail.includedTitle')} items={view.includedFactors} />
      <FactorList title={t('detail.excludedTitle')} items={view.excludedFactors} />
      {view.disclaimer !== null && <Text style={styles.disclaimer}>{view.disclaimer}</Text>}
      <TariffSource view={view} />
      {view.link !== null && <LinkButton label={t('detail.openProvider')} url={view.link} />}
      <View style={styles.section}>
        <Text style={styles.row}>
          {t('results.pickupEta')}: {view.eta}
        </Text>
        <Text style={styles.row}>{view.availability}</Text>
        <Text style={styles.row}>
          {t('results.sourceLabel')}: {view.source}
        </Text>
        <Text style={styles.row}>
          {t('results.retrievedAtLabel')}: {view.retrievedAt}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  title: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  heading: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  price: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  row: { fontSize: typography.caption, color: colors.text },
  disclaimer: { fontSize: typography.caption, color: colors.textMuted },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletText: { flex: 1 },
  link: {
    ...touch.link,
    fontSize: typography.body,
    color: colors.link,
    textDecorationLine: 'underline',
  },
});
