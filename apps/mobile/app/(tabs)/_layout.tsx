import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useLocale } from '../../src/i18n/LocaleProvider';
import { TABS } from '../../src/navigation/tabs';
import { colors, spacing } from '../../src/theme/tokens';

export default function TabsLayout() {
  const { t } = useLocale();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontWeight: '700' },
        tabBarActiveBackgroundColor: colors.background,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        tabBarItemStyle: { paddingVertical: spacing.xs },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            tabBarAccessibilityLabel: t(tab.titleKey),
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name={focused ? tab.icon : (`${tab.icon}-outline` as const)}
                size={size}
                color={focused ? colors.text : colors.textMuted}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
