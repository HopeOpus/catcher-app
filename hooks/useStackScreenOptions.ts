import { useMemo } from 'react';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useThemedColors } from '@/hooks/useThemedColors';

/** Native header styling shared by every pushed screen. */
export function useStackScreenOptions(): NativeStackNavigationOptions {
  const { colors } = useThemedColors();

  return useMemo(
    () => ({
      headerShown: true,
      headerBackButtonDisplayMode: 'minimal',
      headerTintColor: colors.brand,
      headerShadowVisible: false,
      headerStyle: { backgroundColor: colors.background },
      headerTitleStyle: { fontFamily: 'Archivo_600SemiBold', fontSize: 17, color: colors.foreground },
      headerLargeTitleStyle: { fontFamily: 'Archivo_700Bold', color: colors.foreground },
      contentStyle: { backgroundColor: colors.background },
    }),
    [colors]
  );
}
