import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useClerk } from '@clerk/expo';
import { CircleX } from 'lucide-react-native';
import { Button, Card, Input, ScrollBody, Text } from '@/components/ui';
import { useDeleteAccount } from '@/services/api-hooks';
import { useThemedColors } from '@/hooks/useThemedColors';

const CONSEQUENCES = [
  'Every property you registered is permanently deleted.',
  'Your ownership records are removed from the public registry.',
  'Payment history and security credit are deleted.',
  "You lose access straight away, and it can't be recovered.",
];

const CONFIRM_WORD = 'DELETE';

export default function DeleteAccountScreen() {
  const { colors } = useThemedColors();
  const clerk = useClerk();
  const deleteAccount = useDeleteAccount();
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState('');
  const confirmed = confirm.trim().toUpperCase() === CONFIRM_WORD;

  const submit = async () => {
    try {
      const result = await deleteAccount.mutateAsync({ reason: reason.trim() || undefined });
      if (result.error) throw new Error(result.message);
      if (result.message && result.message !== 'Account deleted successfully.') {
        Alert.alert('Account deleted', result.message);
      }
      await clerk.signOut().catch(() => {});
      router.replace('/');
    } catch (error) {
      Alert.alert("Couldn't delete your account", error instanceof Error ? error.message : 'Try again in a moment.');
    }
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
        <Text variant="title" className="mt-4" accessibilityRole="header">
          Delete your account?
        </Text>
        <Text variant="callout" tone="muted" className="mt-2">
          This is permanent. Here's what happens:
        </Text>

        <Card className="mt-5" style={{ gap: 12 }}>
          {CONSEQUENCES.map((item) => (
            <View key={item} className="flex-row" style={{ gap: 10 }}>
              <CircleX size={18} color={colors.destructive} style={{ marginTop: 1 }} />
              <Text variant="callout" className="flex-1">
                {item}
              </Text>
            </View>
          ))}
        </Card>

        <View className="mt-6">
          <Input
            label="Why are you leaving? (optional)"
            value={reason}
            onChangeText={setReason}
            placeholder="Your feedback helps us improve Catcher"
            multiline
          />
          <Input
            label={`Type ${CONFIRM_WORD} to confirm`}
            value={confirm}
            onChangeText={setConfirm}
            placeholder={CONFIRM_WORD}
            autoCapitalize="characters"
            autoCorrect={false}
            containerClassName="mb-6"
          />
        </View>

        <Button
          label="Delete my account"
          variant="destructive"
          size="lg"
          fullWidth
          disabled={!confirmed}
          loading={deleteAccount.isPending}
          onPress={submit}
        />
      </ScrollBody>
    </KeyboardAvoidingView>
  );
}
