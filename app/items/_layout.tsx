import { Stack } from 'expo-router';
import React from 'react';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function ItemsLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="[id]" options={{ title: 'Property' }} />
      <Stack.Screen name="edit/[id]" options={{ title: 'Edit property', presentation: 'modal' }} />
      <Stack.Screen name="coverage/[coverageId]" options={{ title: 'Property plan' }} />
      <Stack.Screen name="receipts/[receiptNumber]" options={{ title: 'Receipt' }} />
    </Stack>
  );
}
