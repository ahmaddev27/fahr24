import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Favorite } from '@fahr24/contracts';
import { liveRegion, useAnnounce } from '../../src/a11y/announce';
import { targetFromParam, toFillParams } from '../../src/favorites/fillParams';
import { quickFill } from '../../src/favorites/favoritesController';
import { useFavorites } from '../../src/favorites/useFavorites';
import { useLocale } from '../../src/i18n/LocaleProvider';
import { TabScreen } from '../../src/navigation/TabScreen';
import { InlineError, StateView } from '../../src/states/StateView';
import { colors, radius, spacing, typography, touch } from '../../src/theme/tokens';

const ICONS = { HOME: 'home-outline', WORK: 'briefcase-outline', SAVED: 'star-outline' } as const;

function Heading() {
  const { t } = useLocale();
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('favorites.title')}
      </Text>
      <Text style={styles.body}>{t('favorites.intro')}</Text>
    </View>
  );
}

function GuestPrompt() {
  const { t } = useLocale();
  return (
    <TabScreen>
      <Heading />
      <Text style={styles.body}>{t('favorites.guest')}</Text>
      <Link accessibilityRole="link" href="/sign-in" style={styles.link}>
        {t('favorites.signIn')}
      </Link>
    </TabScreen>
  );
}

interface RowProps {
  favorite: Favorite;
  onPick: () => void;
  onRemove: () => void;
}

function FavoriteRow({ favorite, onPick, onRemove }: RowProps) {
  const { t } = useLocale();
  const label = t(`favorites.labels.${favorite.label}`);
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('favorites.pickLabel', { label, name: favorite.displayName })}
        onPress={onPick}
        style={styles.pick}
      >
        <View
          style={styles.icon}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Ionicons name={ICONS[favorite.label]} size={20} color={colors.text} />
        </View>
        <View
          style={styles.texts}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.label}>{label}</Text>
          <Text numberOfLines={1} style={styles.address}>
            {favorite.displayName}
          </Text>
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

function HintCard() {
  const { t } = useLocale();
  return (
    <View style={styles.hint}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name="add-circle-outline" size={20} color={colors.text} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.hintTitle}>{t('favorites.hint.title')}</Text>
        <Text style={styles.hintBody}>{t('favorites.hint.body')}</Text>
      </View>
    </View>
  );
}

export default function FavoritesScreen() {
  const { t } = useLocale();
  const router = useRouter();
  const navigation = useNavigation();
  const target = targetFromParam(useLocalSearchParams().target);
  // "Aus Favoriten" opens this tab in pickup mode; drop the mode when the tab loses focus so a
  // later visit from the tab bar fills the destination again.
  useFocusEffect(
    useCallback(() => () => navigation.setParams({ target: undefined } as never), [navigation]),
  );
  const { state, controller } = useFavorites();
  useAnnounce(state.status === 'loading' ? t('favorites.loading') : null);

  if (state.status === 'guest') return <GuestPrompt />;
  if (state.status === 'loading') {
    return (
      <TabScreen>
        <Heading />
        <ActivityIndicator accessibilityLabel={t('favorites.loading')} {...liveRegion} />
      </TabScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <TabScreen>
        <StateView type="error" kind={state.kind} onRetry={() => void controller.load()} />
      </TabScreen>
    );
  }

  const fill = (favorite: Favorite) =>
    router.navigate({
      pathname: '/',
      params: toFillParams(target, quickFill(favorite), Date.now()),
    });
  return (
    <TabScreen>
      <Heading />
      {state.error && <InlineError kind={state.error} />}
      {state.favorites.length === 0 && <StateView type="empty" message={t('favorites.empty')} />}
      {state.favorites.map((favorite) => (
        <FavoriteRow
          key={favorite.id}
          favorite={favorite}
          onPick={() => fill(favorite)}
          onRemove={() => void controller.remove(favorite.id)}
        />
      ))}
      <HintCard />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  body: { fontSize: typography.body, color: colors.textMuted },
  link: { ...touch.link, fontSize: typography.body, color: colors.link, fontWeight: '600' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  pick: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, ...touch.target },
  icon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  label: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  address: { fontSize: typography.caption, color: colors.textMuted },
  removeButton: { ...touch.target, alignItems: 'center', paddingHorizontal: spacing.sm },
  remove: { fontSize: typography.caption, color: colors.error, fontWeight: '600' },
  hint: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  hintTitle: { fontSize: typography.body, fontWeight: '700', color: colors.text },
  hintBody: { fontSize: typography.caption, color: colors.textMuted },
});
