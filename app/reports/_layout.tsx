import { Stack } from 'expo-router';
import React from 'react';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function ReportsLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="new" options={{ title: 'Report stolen', presentation: 'modal' }} />
    </Stack>
  );
}
