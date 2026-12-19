import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { liveRegion, useAnnounce } from '../src/a11y/announce';
import { getApiClient, type CompareState } from '../src/api/client';
import { useLocale } from '../src/i18n/LocaleProvider';
import { rememberCompare } from '../src/search/offerStore';
import { describeQuote, hasDemoData, type QuoteView } from '../src/search/presentation';
import { QuoteActions } from '../src/search/QuoteActions';
import { describeRoute, type RouteView, type TripParams } from '../src/search/routeSummary';
import { initialSort, sortOptions, toggleSort, type SortBy } from '../src/search/sorting';
import { validateSearch } from '../src/search/validation';
import { StateView } from '../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

function useCompare(params: Record<string, string | string[] | undefined>): {
  state: CompareState;
  retry: () => void;
} {
  const [state, setState] = useState<CompareState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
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
      setState({ status: 'error', kind: 'validation' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    void getApiClient()
      .compare(validated.request)
      .then((result) => {
        if (cancelled) return;
        if (result.status === 'success') rememberCompare(result.response);
        setState(result);
      });
    return () => {
      cancelled = true;
    };
  }, [key, sortBy, attempt]);
  return { state, retry: () => setAttempt((n) => n + 1) };
}

function tripParams(params: Record<string, string | string[] | undefined>): TripParams {
  return {
    pickupLat: param(params.pickupLat),
    pickupLng: param(params.pickupLng),
    destLat: param(params.destLat),
    destLng: param(params.destLng),
    pickupText: param(params.pickupText),
    destText: param(params.destText),
  };
}

function RouteCard({ view }: { view: RouteView }) {
  const { t } = useLocale();
  return (
    <View accessible accessibilityLabel={view.accessibilityLabel} style={styles.routeCard}>
      <Text style={styles.provider}>{t('results.route.title')}</Text>
      <Row label={t('results.route.distance')} value={view.distance} />
      <Row label={t('results.route.duration')} value={view.duration} />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.row}>
      <Text style={styles.rowLabel}>{label}: </Text>
      {value}
    </Text>
  );
}

function QuoteCard({
  view,
  onPress,
  actions,
}: {
  view: QuoteView;
  onPress: () => void;
  actions: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={view.accessibilityLabel}
        accessibilityHint={t('results.quote.hint')}
        onPress={onPress}
        style={styles.cardBody}
      >
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.provider}>{view.provider}</Text>
          <Text style={styles.product}>{view.product}</Text>
          <Text style={styles.price}>{view.price}</Text>
          {view.kind !== null && <Text style={styles.row}>{view.kind}</Text>}
          <Row label={t('results.pickupEta')} value={view.eta} />
          <Text style={styles.row}>{view.availability}</Text>
          <Row label={t('results.sourceLabel')} value={view.source} />
          <Row label={t('results.retrievedAtLabel')} value={view.retrievedAt} />
        </View>
      </Pressable>
      {actions}
    </View>
  );
}

function SortToggle({ sortBy, onToggle }: { sortBy: SortBy; onToggle: () => void }) {
  const { t } = useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('results.sort.label')}: ${t(`results.sort.${sortBy}`)}`}
      accessibilityHint={t('results.sortHint')}
      onPress={onToggle}
      style={styles.sortToggle}
    >
      <Text style={styles.row}>
        {t('results.sort.label')}: {t(`results.sort.${sortBy}`)}
      </Text>
    </Pressable>
  );
}

export default function ResultsScreen() {
  const { t, locale, i18n } = useLocale();
  const params = useLocalSearchParams();
  const router = useRouter();
  const { state, retry } = useCompare(params);
  const [sortBy, setSortBy] = useState<SortBy>(() => initialSort(param(params.sortBy)));
  const resultCount = state.status === 'success' ? state.response.options.length : null;
  useAnnounce(
    state.status === 'loading'
      ? t('results.loading')
      : resultCount !== null
        ? t('results.count', { count: resultCount })
        : null,
  );

  if (state.status === 'loading') {
    return (
      <ActivityIndicator
        style={styles.center}
        accessibilityLabel={t('results.loading')}
        {...liveRegion}
      />
    );
  }
  if (state.status === 'error') {
    return <StateView type="error" kind={state.kind} onRetry={retry} />;
  }
  if (state.status === 'empty') return <StateView type="empty" message={t('results.empty')} />;

  const { options, route } = state.response;
  const routeView = describeRoute(route, locale, i18n);
  const trip = tripParams(params);
  return (
    <View style={styles.container}>
      {hasDemoData(options) && (
        <Text accessibilityRole="alert" style={styles.demoBanner}>
          {t('results.demoBanner')}
        </Text>
      )}
      <SortToggle sortBy={sortBy} onToggle={() => setSortBy(toggleSort)} />
      <Link
        accessibilityRole="link"
        href={{ pathname: '/favorite-save', params: { ...trip } }}
        style={styles.saveLink}
      >
        {t('favorites.saveFromResults')}
      </Link>
      {routeView !== null && <RouteCard view={routeView} />}
      <Text {...liveRegion} style={styles.count}>
        {t('results.count', { count: options.length })}
      </Text>
      <FlatList
        data={sortOptions(options, sortBy)}
        keyExtractor={(quote) => quote.quoteId}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <QuoteCard
            view={describeQuote(item, locale, i18n)}
            actions={<QuoteActions quote={item} trip={trip} />}
            onPress={() =>
              router.push({
                pathname: '/offer',
                params: { id: item.quoteId, requestId: state.response.requestId },
              })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.md },
  message: { padding: spacing.lg, fontSize: typography.body, color: colors.textMuted },
  saveLink: {
    ...touch.link,
    paddingHorizontal: spacing.md,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.text,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sortToggle: {
    ...touch.target,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  demoBanner: {
    backgroundColor: colors.warningBackground,
    color: colors.text,
    padding: spacing.md,
    fontSize: typography.body,
    fontWeight: '700',
  },
  routeCard: {
    margin: spacing.md,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardBody: { gap: spacing.xs, ...touch.target },
  count: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    fontSize: typography.caption,
    color: colors.textMuted,
  },
  provider: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  product: { fontSize: typography.caption, color: colors.textMuted },
  price: { fontSize: typography.title, fontWeight: '700', color: colors.text },
  row: { fontSize: typography.caption, color: colors.text },
  rowLabel: { color: colors.textMuted },
});
