import type { CompareResponse } from '@fahr24/contracts';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocale } from '../src/i18n/LocaleProvider';
import { fetchCompare } from '../src/search/compareApi';
import { describeQuote, hasDemoData, type QuoteView } from '../src/search/presentation';
import { validateSearch } from '../src/search/validation';
import { colors, radius, spacing, typography } from '../src/theme/tokens';

type State =
  { status: 'loading' } | { status: 'error' } | { status: 'done'; response: CompareResponse };

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

function useCompare(params: Record<string, string | string[] | undefined>): State {
  const [state, setState] = useState<State>({ status: 'loading' });
  const sortBy = param(params.sortBy);
  const key = ['pickupLat', 'pickupLng', 'destLat', 'destLng']
    .map((k) => param(params[k]))
    .join('|');

  useEffect(() => {
    const [pickupLat = '', pickupLng = '', destLat = '', destLng = ''] = key.split('|');
    const validated = validateSearch({
      pickupLat,
      pickupLng,
      destLat,
      destLng,
      ...(sortBy === 'price' || sortBy === 'pickupEta' ? { sortBy } : {}),
    });
    if (!validated.ok) {
      setState({ status: 'error' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    fetchCompare(validated.request)
      .then((response) => !cancelled && setState({ status: 'done', response }))
      .catch(() => !cancelled && setState({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [key, sortBy]);
  return state;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.row}>
      <Text style={styles.rowLabel}>{label}: </Text>
      {value}
    </Text>
  );
}

function QuoteCard({ view }: { view: QuoteView }) {
  const { t } = useLocale();
  return (
    <View style={styles.card}>
      <Text style={styles.provider}>{view.provider}</Text>
      <Text style={styles.product}>{view.product}</Text>
      <Text style={styles.price}>{view.price}</Text>
      {view.kind !== null && <Text style={styles.row}>{view.kind}</Text>}
      <Row label={t('results.pickupEta')} value={view.eta} />
      <Text style={styles.row}>{view.availability}</Text>
      <Row label={t('results.sourceLabel')} value={view.source} />
      <Row label={t('results.retrievedAtLabel')} value={view.retrievedAt} />
    </View>
  );
}

export default function ResultsScreen() {
  const { t, locale, i18n } = useLocale();
  const state = useCompare(useLocalSearchParams());

  if (state.status === 'loading') {
    return <ActivityIndicator style={styles.center} accessibilityLabel={t('results.loading')} />;
  }
  if (state.status === 'error') return <Text style={styles.message}>{t('results.error')}</Text>;

  const { options } = state.response;
  return (
    <View style={styles.container}>
      {hasDemoData(options) && (
        <Text accessibilityRole="alert" style={styles.demoBanner}>
          {t('results.demoBanner')}
        </Text>
      )}
      <FlatList
        data={options}
        keyExtractor={(quote) => quote.quoteId}
        ListEmptyComponent={<Text style={styles.message}>{t('results.empty')}</Text>}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <QuoteCard view={describeQuote(item, locale, i18n)} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.md },
  message: { padding: spacing.lg, fontSize: typography.body, color: colors.textMuted },
  demoBanner: {
    backgroundColor: colors.warningBackground,
    color: colors.text,
    padding: spacing.md,
    fontSize: typography.body,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  provider: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  product: { fontSize: typography.caption, color: colors.textMuted },
  price: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  row: { fontSize: typography.caption, color: colors.text },
  rowLabel: { color: colors.textMuted },
});
