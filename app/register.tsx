import React from 'react';
import { Pressable } from 'react-native';
import { router, Stack } from 'expo-router';
import { RegisterPropertyFlow } from '@/components/register/RegisterPropertyFlow';
import { Text } from '@/components/ui';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function RegisterPropertyScreen() {
  const header = useStackScreenOptions();

  return (
    <>
      <Stack.Screen
        options={{
          ...header,
          title: 'Register property',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.back()}>
              <Text variant="callout" tone="brand">
                Cancel
              </Text>
            </Pressable>
          ),
        }}
      />
      <RegisterPropertyFlow />
    </>
  );
}
