import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Coordinates, Favorite } from '@fahr24/contracts';
import { liveRegion, useAnnounce } from '../../src/a11y/announce';
import { AddressAutocompleteField } from '../../src/places/AddressAutocompleteField';
import type { SelectedPlace } from '../../src/places/autocompleteController';
import { CurrentLocationButton } from '../../src/location/CurrentLocationButton';
import { isSameAddress } from '../../src/location/sameAddress';
import { parseFillParams, type FillTarget } from '../../src/favorites/fillParams';
import { favoriteChips } from '../../src/favorites/chips';
import { quickFill } from '../../src/favorites/favoritesController';
import { useFavorites } from '../../src/favorites/useFavorites';
import { useLocale } from '../../src/i18n/LocaleProvider';
import { TabScreen } from '../../src/navigation/TabScreen';
import { canOfferManualCoordinates, showManualCoordinates } from '../../src/search/coordinateGate';
import { canSwap, swapEnds } from '../../src/search/swap';
import {
  parseCoordinate,
  validateSearch,
  type SearchField,
  type SearchInput,
  type SortBy,
} from '../../src/search/validation';
import { colors, radius, spacing, typography, touch } from '../../src/theme/tokens';

const EMPTY: SearchInput = { pickupLat: '', pickupLng: '', destLat: '', destLng: '' };

interface CoordinateFieldProps {
  label: string;
  accessibilityLabel: string;
  value: string;
  invalid: boolean;
  onChangeText: (text: string) => void;
}

function CoordinateField(props: CoordinateFieldProps) {
  const { label, accessibilityLabel, value, invalid, onChangeText } = props;
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        keyboardType="numbers-and-punctuation"
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        style={[fieldStyles.input, invalid && fieldStyles.inputInvalid]}
      />
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontSize: typography.caption, color: colors.textMuted },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: typography.body,
    color: colors.text,
    backgroundColor: colors.background,
  },
  inputInvalid: { borderColor: colors.error },
});

const targetOf = (field: SearchField): FillTarget =>
  field.startsWith('pickup') ? 'pickup' : 'destination';

function toCoordinates(latText: string, lngText: string): Coordinates | null {
  const lat = parseCoordinate(latText);
  const lng = parseCoordinate(lngText);
  return lat === null || lng === null ? null : { lat, lng };
}

function placeOf(label: string | undefined, lat: string, lng: string): SelectedPlace | undefined {
  const location = toCoordinates(lat, lng);
  if (!location) return undefined;
  return { placeId: 'swap', description: label ?? '', location };
}

function FavoriteChips({ onPick }: { onPick: (favorite: Favorite) => void }) {
  const { t } = useLocale();
  const { state } = useFavorites();
  if (state.status !== 'ready' || state.favorites.length === 0) return null;
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupLabel}>
        {t('search.start.favorites')}
      </Text>
      <View style={styles.chips}>
        {favoriteChips(state.favorites).map(({ favorite, labelKey, text }) => {
          const name = text ?? t(labelKey);
          return (
            <Pressable
              key={favorite.id}
              accessibilityRole="button"
              accessibilityLabel={t('search.start.chipLabel', { name })}
              onPress={() => onPick(favorite)}
              style={styles.chip}
            >
              <Text style={styles.chipText}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function StartScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const [input, setInput] = useState<SearchInput>(EMPTY);
  const [labels, setLabels] = useState<Partial<Record<FillTarget, string>>>({});
  const [invalid, setInvalid] = useState<SearchField[]>([]);
  const [prefill, setPrefill] = useState<Partial<Record<FillTarget, SelectedPlace>>>({});
  const [manualEnabled, setManualEnabled] = useState(false);
  const fillParams = useLocalSearchParams();
  const fill = parseFillParams(fillParams);
  const fillKey = fill ? `${fill.target}|${fill.at}` : '';
  const manual = showManualCoordinates({ isDev: __DEV__, enabled: manualEnabled });

  // Quick-fill: same shape the autocomplete field produces (text plus coordinates).
  const applyFill = (target: FillTarget, address: string, coordinates: Coordinates) => {
    const [latField, lngField] =
      target === 'pickup'
        ? (['pickupLat', 'pickupLng'] as const)
        : (['destLat', 'destLng'] as const);
    setInput((prev) => ({
      ...prev,
      [latField]: String(coordinates.lat),
      [lngField]: String(coordinates.lng),
    }));
    setPrefill((prev) => ({
      ...prev,
      [target]: { placeId: 'favorite', description: address, location: coordinates },
    }));
    setLabels((prev) => ({ ...prev, [target]: address }));
  };

  useEffect(() => {
    if (fill) applyFill(fill.target, fill.address, fill.coordinates);
  }, [fillKey]);

  const set = (field: SearchField) => (text: string) => {
    setLabels((prev) => ({ ...prev, [targetOf(field)]: '' }));
    setInput((prev) => ({ ...prev, [field]: text }));
  };
  const setSort = (sortBy: SortBy) => setInput((prev) => ({ ...prev, sortBy }));
  const setPlace = (latField: SearchField, lngField: SearchField) => (place: SelectedPlace) => {
    setLabels((prev) => ({ ...prev, [targetOf(latField)]: place.description }));
    setInput((prev) => ({
      ...prev,
      [latField]: String(place.location.lat),
      [lngField]: String(place.location.lng),
    }));
  };
  const clearPlace = (latField: SearchField, lngField: SearchField) => () => {
    setLabels((prev) => ({ ...prev, [targetOf(latField)]: '' }));
    setInput((prev) => ({ ...prev, [latField]: '', [lngField]: '' }));
  };

  const setCurrentLocation = (coords: Coordinates) => {
    const label = t('results.copy.currentLocation');
    setLabels((prev) => ({ ...prev, pickup: label }));
    setInput((prev) => ({ ...prev, pickupLat: String(coords.lat), pickupLng: String(coords.lng) }));
    setPrefill((prev) => ({
      ...prev,
      pickup: { placeId: 'current-location', description: label, location: coords },
    }));
  };

  const swap = () => {
    const next = swapEnds({ input, labels });
    setInput(next.input);
    setLabels(next.labels);
    setPrefill({
      pickup: placeOf(next.labels.pickup, next.input.pickupLat, next.input.pickupLng),
      destination: placeOf(next.labels.destination, next.input.destLat, next.input.destLng),
    });
  };

  const sameAddress = useMemo(
    () =>
      isSameAddress(
        toCoordinates(input.pickupLat, input.pickupLng),
        toCoordinates(input.destLat, input.destLng),
      ),
    [input.pickupLat, input.pickupLng, input.destLat, input.destLng],
  );

  useAnnounce(sameAddress ? t('search.sameAddress') : null);
  const [submitCount, setSubmitCount] = useState(0);
  useAnnounce(invalid.length > 0 ? t('search.invalid') : null, submitCount);

  const submit = () => {
    const result = validateSearch(input);
    setSubmitCount((n) => n + 1);
    setInvalid(result.ok ? [] : result.invalid);
    if (!result.ok) return;
    const { pickup, destination, sortBy } = result.request;
    router.push({
      pathname: '/results',
      params: {
        pickupLat: String(pickup.lat),
        pickupLng: String(pickup.lng),
        destLat: String(destination.lat),
        destLng: String(destination.lng),
        ...(labels.pickup ? { pickupText: labels.pickup } : {}),
        ...(labels.destination ? { destText: labels.destination } : {}),
        ...(sortBy ? { sortBy } : {}),
      },
    });
  };

  const field = (name: SearchField, label: string, section: string) => (
    <CoordinateField
      label={label}
      accessibilityLabel={t('search.fieldLabel', { section, field: label })}
      value={input[name]}
      invalid={invalid.includes(name)}
      onChangeText={set(name)}
    />
  );

  const addressField = (target: FillTarget, lat: SearchField, lng: SearchField) => {
    const section = t(target === 'pickup' ? 'search.pickup' : 'search.destination');
    return (
      <AddressAutocompleteField
        label={section}
        accessibilityLabel={t('search.fieldLabel', {
          section,
          field: t('search.address.label'),
        })}
        onSelect={setPlace(lat, lng)}
        onClear={clearPlace(lat, lng)}
        prefill={prefill[target] ?? null}
      />
    );
  };

  return (
    <TabScreen>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('search.start.title')}
        </Text>
        <Text style={styles.body}>{t('search.start.intro')}</Text>
      </View>
      <View style={styles.card}>
        {addressField('pickup', 'pickupLat', 'pickupLng')}
        <Link
          accessibilityRole="link"
          href={{ pathname: '/favorites', params: { target: 'pickup' } }}
          style={styles.favoritesLink}
        >
          {t('search.start.fromFavorites')}
        </Link>
        <View style={styles.swapRow}>
          <View style={styles.divider} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('search.start.swap')}
            accessibilityState={{ disabled: !canSwap(input) }}
            disabled={!canSwap(input)}
            onPress={swap}
            style={[styles.swapButton, !canSwap(input) && styles.swapDisabled]}
          >
            <Ionicons name="swap-vertical" size={20} color={colors.text} />
          </Pressable>
        </View>
        {addressField('destination', 'destLat', 'destLng')}
        <CurrentLocationButton onLocation={setCurrentLocation} />
      </View>
      {canOfferManualCoordinates(__DEV__) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('search.start.manualToggle')}
          accessibilityState={{ expanded: manual }}
          onPress={() => setManualEnabled((on) => !on)}
          style={styles.manualToggle}
        >
          <Text style={styles.manualToggleText}>{t('search.start.manualToggle')}</Text>
        </Pressable>
      )}
      {manual && (
        <View style={styles.card}>
          {field('pickupLat', t('search.lat'), t('search.pickup'))}
          {field('pickupLng', t('search.lng'), t('search.pickup'))}
          {field('destLat', t('search.lat'), t('search.destination'))}
          {field('destLng', t('search.lng'), t('search.destination'))}
        </View>
      )}
      <FavoriteChips
        onPick={(favorite) => {
          const { address, coordinates } = quickFill(favorite);
          applyFill('destination', address, coordinates);
        }}
      />
      <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.groupLabel}>
          {t('search.sortBy')}
        </Text>
        <View style={styles.segmented}>
          {(['price', 'pickupEta'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={t(value === 'price' ? 'search.sortPrice' : 'search.sortEta')}
              accessibilityState={{ selected: input.sortBy === value }}
              onPress={() => setSort(value)}
              style={[styles.segment, input.sortBy === value && styles.segmentActive]}
            >
              <Text style={styles.segmentText}>
                {t(value === 'price' ? 'search.sortPrice' : 'search.sortEta')}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {sameAddress && (
        <Text accessibilityRole="alert" {...liveRegion} style={styles.warning}>
          {t('search.sameAddress')}
        </Text>
      )}
      {invalid.length > 0 && (
        <Text accessibilityRole="alert" {...liveRegion} style={styles.error}>
          {t('search.invalid')}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('search.submit')}
        onPress={submit}
        style={styles.submit}
      >
        <Text style={styles.submitText}>{t('search.submit')}</Text>
      </Pressable>
      <Text style={styles.privacy}>{t('search.start.privacy')}</Text>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '800', color: colors.text },
  body: { fontSize: typography.body, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  swapButton: {
    ...touch.target,
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  swapDisabled: { opacity: 0.5 },
  favoritesLink: {
    ...touch.link,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.link,
  },
  manualToggle: { ...touch.target, alignSelf: 'flex-start' },
  manualToggleText: { fontSize: typography.caption, fontWeight: '600', color: colors.link },
  group: { gap: spacing.sm },
  groupLabel: { fontSize: typography.caption, fontWeight: '700', color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    ...touch.target,
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { fontSize: typography.caption, fontWeight: '600', color: colors.text },
  segmented: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  segment: { ...touch.target, flex: 1, alignItems: 'center', borderRadius: radius.md - 3 },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  warning: { fontSize: typography.caption, color: colors.error },
  error: { fontSize: typography.caption, color: colors.error },
  submit: {
    minHeight: 56,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.md + 2,
    padding: spacing.md,
    alignItems: 'center',
  },
  submitText: { fontSize: 17, fontWeight: '800', color: colors.onPrimary },
  privacy: { fontSize: typography.caption, color: colors.textMuted },
});
