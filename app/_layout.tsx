import '@/globals.css'

import { useCallback, useEffect, useState } from 'react';
import { ClerkProvider, useAuth as useClerkAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import {
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/archivo';
import { Stack } from "expo-router";
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useThemedColors } from "@/hooks/useThemedColors";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from '@/contexts/session-context';
import { AccountProvider } from '@/contexts/account-context';
import { AnimatedSplash } from '@/components/brand/AnimatedSplash';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

if (!publishableKey) {
  throw new Error('Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to the mobile app .env file.');
}

function RootNavigator() {
  const { theme, colors } = useThemedColors();
  const { user } = useSession();
  const pushed = useStackScreenOptions();

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth/verify-email" />
        <Stack.Screen name="auth/forgot-password" />
        <Stack.Screen name="auth/reset-password" />

        <Stack.Screen name="info" options={{ ...pushed, title: 'How Catcher works' }} />
        <Stack.Screen name="about" options={{ ...pushed, title: 'About Catcher' }} />
        <Stack.Screen name="privacy" options={{ ...pushed, title: 'Privacy' }} />
        <Stack.Screen name="help-support" options={{ ...pushed, title: 'Help & support' }} />
        <Stack.Screen name="legal" />

        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="items" />
          <Stack.Screen name="wallet" />
          <Stack.Screen name="reports" />
          <Stack.Screen name="registry" />
          <Stack.Screen name="business" />
          <Stack.Screen name="register" options={{ presentation: 'modal' }} />
          <Stack.Screen name="notifications" options={{ ...pushed, title: 'Notifications' }} />
          <Stack.Screen name="profile" options={{ ...pushed, title: 'My profile' }} />
          <Stack.Screen name="delete-account" options={{ ...pushed, title: 'Delete account', presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/** Holds the native splash until fonts load, then plays the animated splash. */
function LaunchGate({ children }: { children: React.ReactNode }) {
  const { colors } = useThemedColors();
  const { isLoaded: authLoaded } = useClerkAuth();
  const [fontsLoaded, fontError] = useFonts({
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
  });
  const [splashDone, setSplashDone] = useState(false);
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady]);

  const finishSplash = useCallback(() => setSplashDone(true), []);

  if (!fontsReady) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {children}
      {!splashDone ? <AnimatedSplash ready={authLoaded} onFinish={finishSplash} /> : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <LaunchGate>
          <SessionProvider>
            <AccountProvider>
              <RootNavigator />
            </AccountProvider>
          </SessionProvider>
        </LaunchGate>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
