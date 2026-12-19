export interface TabConfig {
  name: 'index' | 'favorites' | 'account';
  titleKey: string;
  /** Ionicons glyph; the focused tab uses the filled form, others the `-outline` form. */
  icon: 'search' | 'heart' | 'person';
}

export const TABS: readonly TabConfig[] = [
  { name: 'index', titleKey: 'tabs.search', icon: 'search' },
  { name: 'favorites', titleKey: 'tabs.favorites', icon: 'heart' },
  { name: 'account', titleKey: 'tabs.account', icon: 'person' },
];
