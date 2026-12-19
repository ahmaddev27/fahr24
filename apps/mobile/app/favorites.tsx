import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Favorite } from '@fahr24/contracts';
import { liveRegion, useAnnounce } from '../src/a11y/announce';
import { useLocale } from '../src/i18n/LocaleProvider';
import { isFillTarget, toFillParams, type FillTarget } from '../src/favorites/fillParams';
import { quickFill } from '../src/favorites/favoritesController';
import { useFavorites } from '../src/favorites/useFavorites';
import { InlineError, StateView } from '../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../src/theme/tokens';

function targetParam(value: string | string[] | undefined): FillTarget {
  const text = (Array.isArray(value) ? value[0] : value) ?? '';
  return isFillTarget(text) ? text : 'destination';
}

function GuestPrompt() {
  const { t } = useLocale();
  return (
    <View style={styles.container}>
      <Text style={styles.body}>{t('favorites.guest')}</Text>
      <Link accessibilityRole="link" href="/sign-in" style={styles.link}>
        {t('favorites.signIn')}
      </Link>
    </View>
  );
}

interface RowProps {
  favorite: Favorite;
  onPick: () => void;
  onRemove: () => void;
}

function FavoriteRow({ favorite, onPick, onRemove }: RowProps) {
  const { t } = useLocale();
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('favorites.pickLabel', {
          label: t(`favorites.labels.${favorite.label}`),
          name: favorite.displayName,
        })}
        onPress={onPick}
        style={styles.pick}
      >
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.label}>{t(`favorites.labels.${favorite.label}`)}</Text>
          <Text style={styles.body}>{favorite.displayName}</Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('favorites.removeLabel', { name: favorite.displayName })}
        onPress={onRemove}
        style={styles.removeButton}
      >
        <Text style={styles.remove}>{t('favorites.remove')}</Text>
      </Pressable>
    </View>
  );
}

export default function FavoritesScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useLocalSearchParams();
  const target = targetParam(params.target);
  const { state, controller } = useFavorites();
  useAnnounce(state.status === 'loading' ? t('favorites.loading') : null);

  if (state.status === 'guest') return <GuestPrompt />;
  if (state.status === 'loading') {
    return (
      <ActivityIndicator
        style={styles.center}
        accessibilityLabel={t('favorites.loading')}
        {...liveRegion}
      />
    );
  }
  if (state.status === 'error') {
    return <StateView type="error" kind={state.kind} onRetry={() => void controller.load()} />;
  }

  const fill = (favorite: Favorite) =>
    router.navigate({
      pathname: '/search',
      params: toFillParams(target, quickFill(favorite), Date.now()),
    });
  return (
    <View style={styles.container}>
      {state.error && <InlineError kind={state.error} />}
      <FlatList
        data={state.favorites}
        keyExtractor={(favorite) => favorite.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<StateView type="empty" message={t('favorites.empty')} />}
        renderItem={({ item }) => (
          <FavoriteRow
            favorite={item}
            onPick={() => fill(item)}
            onRemove={() => void controller.remove(item.id)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  center: { flex: 1 },
  list: { gap: spacing.md },
  message: { padding: spacing.lg, fontSize: typography.body, color: colors.textMuted },
  body: { fontSize: typography.body, color: colors.text },
  label: { fontSize: typography.caption, color: colors.textMuted, fontWeight: '700' },
  link: { ...touch.link, fontSize: typography.body, color: colors.text, fontWeight: '600' },
  error: { fontSize: typography.caption, color: colors.error },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pick: { flex: 1, gap: spacing.xs, ...touch.target },
  removeButton: { ...touch.target, alignItems: 'center' },
  remove: { fontSize: typography.caption, color: colors.error },
});
