import '@/globals.css'

import { ClerkProvider } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/archivo';
import { Stack } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { useThemedColors } from "@/hooks/useThemedColors";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from '@/contexts/session-context';
import React, { useEffect } from 'react';
import { Text, TextInput } from 'react-native';

const queryClient = new QueryClient();
const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
const DEFAULT_FONT_FAMILY = 'Archivo_400Regular';

if (!publishableKey) {
  throw new Error('Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY to the mobile app .env file.');
}

function applyGlobalFontDefaults() {
  const textDefaults = Text.defaultProps ?? {};
  const textStyles = Array.isArray(textDefaults.style)
    ? textDefaults.style.filter(Boolean)
    : textDefaults.style
      ? [textDefaults.style]
      : [];

  Text.defaultProps = {
    ...textDefaults,
    style: [{ fontFamily: DEFAULT_FONT_FAMILY }, ...textStyles],
  };

  const inputDefaults = TextInput.defaultProps ?? {};
  const inputStyles = Array.isArray(inputDefaults.style)
    ? inputDefaults.style.filter(Boolean)
    : inputDefaults.style
      ? [inputDefaults.style]
      : [];

  TextInput.defaultProps = {
    ...inputDefaults,
    style: [{ fontFamily: DEFAULT_FONT_FAMILY }, ...inputStyles],
  };
}

function RootNavigator() {
  const { theme } = useThemedColors();
  const { user } = useSession();

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="info" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="auth/verify-email" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="auth/forgot-password" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="auth/reset-password" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Protected
          guard={!!user}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="items" options={{ headerShown: false }} />
          <Stack.Screen name="wallet" options={{ headerShown: false }} />
          <Stack.Screen name="notifications" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      applyGlobalFontDefaults();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <RootNavigator />
        </SessionProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
