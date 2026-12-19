import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Coordinates } from '@fahr24/contracts';
import { liveRegion, useAnnounce } from '../src/a11y/announce';
import { AddressAutocompleteField } from '../src/places/AddressAutocompleteField';
import type { SelectedPlace } from '../src/places/autocompleteController';
import { CurrentLocationButton } from '../src/location/CurrentLocationButton';
import { isSameAddress } from '../src/location/sameAddress';
import { parseFillParams, type FillTarget } from '../src/favorites/fillParams';
import { useLocale } from '../src/i18n/LocaleProvider';
import {
  parseCoordinate,
  validateSearch,
  type SearchField,
  type SearchInput,
  type SortBy,
} from '../src/search/validation';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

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
    <View style={styles.field}>
      <Text style={styles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        keyboardType="numbers-and-punctuation"
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        style={[styles.input, invalid && styles.inputInvalid]}
      />
    </View>
  );
}

const targetOf = (field: SearchField): FillTarget =>
  field.startsWith('pickup') ? 'pickup' : 'destination';

function toCoordinates(latText: string, lngText: string): Coordinates | null {
  const lat = parseCoordinate(latText);
  const lng = parseCoordinate(lngText);
  return lat === null || lng === null ? null : { lat, lng };
}

export default function SearchScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const [input, setInput] = useState<SearchInput>(EMPTY);
  const [labels, setLabels] = useState<Partial<Record<FillTarget, string>>>({});
  const [invalid, setInvalid] = useState<SearchField[]>([]);
  const [prefill, setPrefill] = useState<Partial<Record<FillTarget, SelectedPlace>>>({});
  const fillParams = useLocalSearchParams();
  const fill = parseFillParams(fillParams);
  const fillKey = fill ? `${fill.target}|${fill.at}` : '';

  // Quick-fill from a favorite: same shape the autocomplete field produces (text plus coordinates).
  useEffect(() => {
    if (!fill) return;
    const place = { placeId: 'favorite', description: fill.address, location: fill.coordinates };
    const [latField, lngField] =
      fill.target === 'pickup'
        ? (['pickupLat', 'pickupLng'] as const)
        : (['destLat', 'destLng'] as const);
    setInput((prev) => ({
      ...prev,
      [latField]: String(fill.coordinates.lat),
      [lngField]: String(fill.coordinates.lng),
    }));
    setPrefill((prev) => ({ ...prev, [fill.target]: place }));
    setLabels((prev) => ({ ...prev, [fill.target]: fill.address }));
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
    setLabels((prev) => ({ ...prev, pickup: t('results.copy.currentLocation') }));
    setInput((prev) => ({ ...prev, pickupLat: String(coords.lat), pickupLng: String(coords.lng) }));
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.hint}>{t('search.hint')}</Text>
      <Text accessibilityRole="header" style={styles.section}>
        {t('search.pickup')}
      </Text>
      <AddressAutocompleteField
        label={t('search.address.label')}
        accessibilityLabel={t('search.fieldLabel', {
          section: t('search.pickup'),
          field: t('search.address.label'),
        })}
        onSelect={setPlace('pickupLat', 'pickupLng')}
        onClear={clearPlace('pickupLat', 'pickupLng')}
        prefill={prefill.pickup ?? null}
      />
      <Link
        accessibilityRole="link"
        href={{ pathname: '/favorites', params: { target: 'pickup' } }}
        style={styles.link}
      >
        {t('favorites.useFavorite')}
      </Link>
      <CurrentLocationButton onLocation={setCurrentLocation} />
      {field('pickupLat', t('search.lat'), t('search.pickup'))}
      {field('pickupLng', t('search.lng'), t('search.pickup'))}
      <Text accessibilityRole="header" style={styles.section}>
        {t('search.destination')}
      </Text>
      <AddressAutocompleteField
        label={t('search.address.label')}
        accessibilityLabel={t('search.fieldLabel', {
          section: t('search.destination'),
          field: t('search.address.label'),
        })}
        onSelect={setPlace('destLat', 'destLng')}
        onClear={clearPlace('destLat', 'destLng')}
        prefill={prefill.destination ?? null}
      />
      <Link
        accessibilityRole="link"
        href={{ pathname: '/favorites', params: { target: 'destination' } }}
        style={styles.link}
      >
        {t('favorites.useFavorite')}
      </Link>
      {field('destLat', t('search.lat'), t('search.destination'))}
      {field('destLng', t('search.lng'), t('search.destination'))}
      <Text style={styles.label}>{t('search.sortBy')}</Text>
      <View style={styles.row}>
        {(['price', 'pickupEta'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={t(value === 'price' ? 'search.sortPrice' : 'search.sortEta')}
            accessibilityState={{ selected: input.sortBy === value }}
            onPress={() => setSort(value)}
            style={[styles.option, input.sortBy === value && styles.optionActive]}
          >
            <Text style={styles.optionText}>
              {t(value === 'price' ? 'search.sortPrice' : 'search.sortEta')}
            </Text>
          </Pressable>
        ))}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  link: { ...touch.link, fontSize: typography.caption, color: colors.text, fontWeight: '600' },
  hint: { fontSize: typography.caption, color: colors.textMuted },
  section: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  field: { gap: spacing.xs },
  label: { fontSize: typography.caption, color: colors.textMuted },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: typography.body,
    color: colors.text,
  },
  inputInvalid: { borderColor: colors.error },
  row: { flexDirection: 'row', gap: spacing.sm },
  option: {
    ...touch.target,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: typography.body, color: colors.text },
  warning: { fontSize: typography.caption, color: colors.error },
  error: { fontSize: typography.caption, color: colors.error },
  submit: {
    ...touch.target,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  submitText: { fontSize: typography.body, fontWeight: '700', color: colors.onPrimary },
});
