import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { House, Package, Search, Siren, UserRound, type LucideIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useThemedColors } from '@/hooks/useThemedColors';

function tabIcon(Icon: LucideIcon) {
  return function TabIcon({ color, focused }: { color: string; focused: boolean }) {
    return <Icon size={24} color={color} strokeWidth={focused ? 2.3 : 1.9} />;
  };
}

export default function TabsLayout() {
  const { colors } = useThemedColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          ...(Platform.OS === 'android' ? { height: 64, paddingBottom: 8, paddingTop: 6 } : null),
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
      screenListeners={{
        tabPress: () => {
          Haptics.selectionAsync().catch(() => {});
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="properties" options={{ title: 'Properties', tabBarIcon: tabIcon(Package) }} />
      <Tabs.Screen name="registry" options={{ title: 'Registry', tabBarIcon: tabIcon(Search) }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports', tabBarIcon: tabIcon(Siren) }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: tabIcon(UserRound) }} />
    </Tabs>
  );
}
