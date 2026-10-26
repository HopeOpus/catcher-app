import { Stack } from 'expo-router';
import React from 'react';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function LegalLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Terms & policies' }} />
      <Stack.Screen name="[slug]" options={{ title: '' }} />
    </Stack>
  );
}
