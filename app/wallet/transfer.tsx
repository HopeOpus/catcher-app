import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Hash, Mail, MessageSquare } from 'lucide-react-native';
import { Banner, Button, Input, ScrollBody, SegmentedControl, Text } from '@/components/ui';
import { useGetWalletSummary, useTransferWalletCredits } from '@/services/api-hooks';
import { formatNumber } from '@/lib/utils';

type RecipientBy = 'email' | 'code';

export default function TransferScreen() {
  const summaryQuery = useGetWalletSummary();
  const transfer = useTransferWalletCredits();
  const available = summaryQuery.data?.data?.wallet.availableBalanceCredits ?? 0;

  const [by, setBy] = useState<RecipientBy>('email');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsed = Number.parseInt(amount, 10);
  const amountError = amount && (!Number.isFinite(parsed) || parsed <= 0)
    ? 'Enter a whole number of credits.'
    : parsed > available
      ? `You have ${formatNumber(available)} credits available.`
      : null;
  const canSend = recipient.trim().length > 0 && parsed > 0 && !amountError;

  const send = () => {
    setError(null);
    const target = recipient.trim();
    if (by === 'email' && !/\S+@\S+\.\S+/.test(target)) {
      setError("That doesn't look like an email address.");
      return;
    }
    Alert.alert(
      `Send ${formatNumber(parsed)} credits?`,
      `To ${target}. Check the recipient carefully before you send.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            const response = await transfer.mutateAsync({
              amountCredits: parsed,
              recipientEmail: by === 'email' ? target.toLowerCase() : undefined,
              recipientReferralCode: by === 'code' ? target.toUpperCase() : undefined,
              note: note.trim() || undefined,
            });
            if (response.error || !response.data) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
              setError(response.message || "The transfer didn't go through.");
              return;
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            Alert.alert('Credits sent', `${formatNumber(response.data.amountCredits)} credits are on their way. Your balance is now ${formatNumber(response.data.senderBalanceCredits)}.`, [
              { text: 'Done', onPress: () => router.back() },
            ]);
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.back()}>
              <Text variant="callout" tone="brand">
                Cancel
              </Text>
            </Pressable>
          ),
        }}
      />
      <ScrollBody>
        <Text variant="callout" tone="muted" className="mb-5 mt-4">
          Send credits to friends and family so they can register their own items. You have{' '}
          <Text variant="callout" className="font-semibold">
            {formatNumber(available)} credits
          </Text>{' '}
          available.
        </Text>

        <Text variant="footnote" className="mb-2 font-semibold">
          Find the recipient by
        </Text>
        <SegmentedControl<RecipientBy>
          className="mb-4"
          value={by}
          onChange={(value) => {
            setBy(value);
            setRecipient('');
            setError(null);
          }}
          options={[
            { value: 'email', label: 'Account email' },
            { value: 'code', label: 'Referral code' },
          ]}
        />
        {by === 'email' ? (
          <Input
            label="Recipient email"
            icon={Mail}
            value={recipient}
            onChangeText={setRecipient}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        ) : (
          <Input
            label="Recipient referral code"
            icon={Hash}
            value={recipient}
            onChangeText={setRecipient}
            placeholder="Their referral code"
            autoCapitalize="characters"
            autoCorrect={false}
          />
        )}
        <Input
          label="Amount"
          value={amount}
          onChangeText={(value) => setAmount(value.replace(/\D/g, ''))}
          placeholder="0"
          keyboardType="number-pad"
          error={amountError}
          trailing={<Text variant="callout" tone="muted">credits</Text>}
        />
        <Input
          label="Note (optional)"
          icon={MessageSquare}
          value={note}
          onChangeText={setNote}
          placeholder="What it's for"
          maxLength={140}
          containerClassName="mb-6"
        />

        {error ? <Banner tone="destructive" title="Transfer not sent" message={error} className="mb-4" /> : null}
        <Button label="Send credits" size="lg" fullWidth disabled={!canSend} loading={transfer.isPending} onPress={send} />
      </ScrollBody>
    </KeyboardAvoidingView>
  );
}
