import { Stack } from 'expo-router';
import React from 'react';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function BusinessLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen
        name="switch"
        options={{
          title: 'Switch account',
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
        }}
      />
    </Stack>
  );
}
