import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Favorite } from '@fahr24/contracts';
import { useLocale } from '../src/i18n/LocaleProvider';
import { isFillTarget, toFillParams, type FillTarget } from '../src/favorites/fillParams';
import { quickFill } from '../src/favorites/favoritesController';
import { useFavorites } from '../src/favorites/useFavorites';
import { colors, radius, spacing, typography } from '../src/theme/tokens';

function targetParam(value: string | string[] | undefined): FillTarget {
  const text = (Array.isArray(value) ? value[0] : value) ?? '';
  return isFillTarget(text) ? text : 'destination';
}

function GuestPrompt() {
  const { t } = useLocale();
  return (
    <View style={styles.container}>
      <Text style={styles.body}>{t('favorites.guest')}</Text>
      <Link href="/sign-in" style={styles.link}>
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
      <Pressable accessibilityRole="button" onPress={onPick} style={styles.pick}>
        <Text style={styles.label}>{t(`favorites.labels.${favorite.label}`)}</Text>
        <Text style={styles.body}>{favorite.displayName}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onRemove}>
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

  if (state.status === 'guest') return <GuestPrompt />;
  if (state.status === 'loading') {
    return <ActivityIndicator style={styles.center} accessibilityLabel={t('favorites.loading')} />;
  }
  if (state.status === 'error') {
    return (
      <Text accessibilityRole="alert" style={styles.message}>
        {t(`favorites.errors.${state.kind}`)}
      </Text>
    );
  }

  const fill = (favorite: Favorite) =>
    router.navigate({
      pathname: '/search',
      params: toFillParams(target, quickFill(favorite), Date.now()),
    });
  return (
    <View style={styles.container}>
      {state.error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {t(`favorites.errors.${state.error}`)}
        </Text>
      )}
      <FlatList
        data={state.favorites}
        keyExtractor={(favorite) => favorite.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.message}>{t('favorites.empty')}</Text>}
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
  link: { fontSize: typography.body, color: colors.text, fontWeight: '600' },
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
  pick: { flex: 1, gap: spacing.xs },
  remove: { fontSize: typography.caption, color: colors.error },
});
