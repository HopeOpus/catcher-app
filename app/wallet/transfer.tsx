import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import StackHeader from '@/components/header.stack';
import { formatWalletCredits } from '@/lib/checkout-artifacts';
import { useThemedColors } from '@/hooks/useThemedColors';
import {
  useGetWalletSummary,
  useTransferWalletCredits,
} from '@/services/api-hooks';

const InputField = ({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  keyboardType,
  helperText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  icon: keyof typeof Ionicons.glyphMap;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  helperText?: string;
}) => (
  <View className="mb-4">
    <Text className="mb-2 text-xs font-medium uppercase tracking-[1.4px] text-muted-foreground">
      {label}
    </Text>
    <View className="flex-row items-center rounded-2xl border border-border/30 bg-background/80 px-4 py-3">
      <Ionicons name={icon} size={18} color="#94a3b8" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        placeholderTextColor="#94a3b8"
        className="ml-3 flex-1 text-base text-foreground"
      />
    </View>
    {helperText ? (
      <Text className="mt-2 text-xs leading-5 text-muted-foreground">
        {helperText}
      </Text>
    ) : null}
  </View>
);

export default function WalletTransferScreen() {
  const { theme, colors } = useThemedColors();
  const walletSummaryQuery = useGetWalletSummary();
  const { mutateAsync: transferCredits, isPending } = useTransferWalletCredits();

  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientReferralCode, setRecipientReferralCode] = useState('');
  const [amountCredits, setAmountCredits] = useState('');
  const [note, setNote] = useState('');

  const walletSummary = walletSummaryQuery.data?.data ?? null;
  const isWalletLoading = walletSummaryQuery.isLoading;
  const availableCredits = walletSummary?.wallet.availableBalanceCredits ?? 0;
  const parsedAmount = Number.parseInt(amountCredits, 10);
  const hasRecipient =
    recipientEmail.trim().length > 0 || recipientReferralCode.trim().length > 0;

  const canSubmit = useMemo(
    () =>
      Number.isFinite(parsedAmount) &&
      parsedAmount > 0 &&
      parsedAmount <= availableCredits &&
      hasRecipient,
    [availableCredits, hasRecipient, parsedAmount],
  );

  const handleTransfer = async () => {
    if (!hasRecipient) {
      Alert.alert(
        'Recipient needed',
        'Add a recipient email or referral code before sending credits.',
      );
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert(
        'Invalid amount',
        'Enter the number of credits you want to send.',
      );
      return;
    }

    const response = await transferCredits({
      amountCredits: parsedAmount,
      recipientEmail: recipientEmail.trim() || undefined,
      recipientReferralCode: recipientReferralCode.trim() || undefined,
      note: note.trim() || undefined,
    });

    if (response.error || !response.data) {
      Alert.alert(
        'Transfer failed',
        response.message || 'We could not complete this transfer right now.',
      );
      return;
    }

    Alert.alert(
      'Transfer sent',
      `${formatWalletCredits(response.data.amountCredits)} has been sent successfully.`,
      [
        {
          text: 'Back to Wallet',
          onPress: () => router.replace('/wallet' as any),
        },
      ],
    );
  };

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Transfer Credits" />

      {isWalletLoading && !walletSummary ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading transfer tools...
          </Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
          >
            <LinearGradient
              colors={
                theme === 'dark'
                  ? ['#0f766e', '#0f172a']
                  : ['#0ea5e9', '#0f766e']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ borderRadius: 28, padding: 22, marginTop: 12 }}
            >
              <Text className="text-xs font-semibold uppercase tracking-[1.6px] text-white/75">
                Available To Transfer
              </Text>
              <Text className="mt-2 text-3xl font-bold text-white">
                {formatWalletCredits(availableCredits)}
              </Text>
              <Text className="mt-2 text-sm leading-6 text-white/80">
                Transfers are internal only. Credits cannot be withdrawn, traded, or converted to cash.
              </Text>
            </LinearGradient>

            <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
              <BlurView
                intensity={theme === 'dark' ? 28 : 45}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={{ padding: 20 }}
              >
                <Text className="mb-4 text-base font-semibold text-foreground">
                  Protect Your Family
                </Text>

                <InputField
                  label="Recipient Email"
                  value={recipientEmail}
                  onChangeText={setRecipientEmail}
                  placeholder="family@example.com"
                  keyboardType="email-address"
                  icon="mail-outline"
                  helperText="Use this if you know the recipient's Catcher account email."
                />

                <InputField
                  label="Recipient Referral Code"
                  value={recipientReferralCode}
                  onChangeText={(value) => setRecipientReferralCode(value.toUpperCase())}
                  placeholder="ABC123"
                  icon="qr-code-outline"
                  helperText="You can use a referral code instead of email when that is easier."
                />

                <InputField
                  label="Amount"
                  value={amountCredits}
                  onChangeText={(value) =>
                    setAmountCredits(value.replace(/[^0-9]/g, ''))
                  }
                  placeholder="50"
                  keyboardType="number-pad"
                  icon="wallet-outline"
                  helperText="Transfer limits: minimum 1 credit, maximum 500 credits per transfer, and 1000 credits per day."
                />

                <InputField
                  label="Note"
                  value={note}
                  onChangeText={setNote}
                  placeholder="For your new laptop registration"
                  icon="document-text-outline"
                  helperText="Optional. Keep it short and helpful for the recipient."
                />

                <TouchableOpacity
                  onPress={handleTransfer}
                  disabled={!canSubmit || isPending}
                  className={`mt-2 overflow-hidden rounded-2xl ${
                    !canSubmit || isPending ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  <LinearGradient
                    colors={['#0f766e', '#14b8a6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      height: 56,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 16,
                      flexDirection: 'row',
                    }}
                  >
                    {isPending ? (
                      <>
                        <ActivityIndicator size="small" color="#ffffff" />
                        <Text className="ml-2 text-base font-semibold text-white">
                          Sending...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="paper-plane-outline" size={18} color="#ffffff" />
                        <Text className="ml-2 text-base font-semibold text-white">
                          Send {parsedAmount > 0 ? formatWalletCredits(parsedAmount) : 'Credits'}
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </BlurView>
            </View>

            <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
              <BlurView
                intensity={theme === 'dark' ? 28 : 45}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={{ padding: 20 }}
              >
                <Text className="text-base font-semibold text-foreground">
                  Transfer Rules
                </Text>
                <View className="mt-4 gap-3">
                  {[
                    'Credits can be sent only to other Catcher users.',
                    'Credits are meant for registrations, premium features, theft alert boosts, and internal transfers.',
                    'Transfers cannot be reversed unless an admin approves it.',
                    'Unused credits still follow their original expiry timeline after transfer.',
                  ].map((rule) => (
                    <View key={rule} className="flex-row items-start">
                      <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                      <Text className="ml-3 flex-1 text-xs leading-6 text-muted-foreground">
                        {rule}
                      </Text>
                    </View>
                  ))}
                </View>
              </BlurView>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
