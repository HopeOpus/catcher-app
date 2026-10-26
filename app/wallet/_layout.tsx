import { Stack } from 'expo-router';
import React from 'react';
import { useStackScreenOptions } from '@/hooks/useStackScreenOptions';

export default function WalletLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: 'Catcher Wallet' }} />
      <Stack.Screen name="transactions" options={{ title: 'Credit activity' }} />
      <Stack.Screen name="transfer" options={{ title: 'Send credit', presentation: 'modal' }} />
      <Stack.Screen name="referrals" options={{ title: 'Referrals' }} />
      <Stack.Screen name="subscriptions" options={{ title: 'Property plans' }} />
      <Stack.Screen name="receipts" options={{ title: 'Billing history' }} />
    </Stack>
  );
}
