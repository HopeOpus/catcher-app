import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

import StackHeader from '@/components/header.stack';
import { formatWalletCredits } from '@/lib/checkout-artifacts';
import {
  formatWalletDate,
  getWalletTransactionMeta,
} from '@/lib/wallet-ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import {
  useGetWalletSummary,
  useGetWalletTransactions,
} from '@/services/api-hooks';

export default function WalletTransactionsScreen() {
  const { theme, colors } = useThemedColors();
  const [refreshing, setRefreshing] = useState(false);

  const walletSummaryQuery = useGetWalletSummary();
  const transactionsQuery = useGetWalletTransactions({ limit: 50 });

  const walletSummary = walletSummaryQuery.data?.data ?? null;
  const transactionData = transactionsQuery.data?.data;
  const transactions = useMemo(() => transactionData ?? [], [transactionData]);

  const totals = useMemo(
    () => ({
      credits: transactions.filter((item) => item.direction === 'credit').length,
      debits: transactions.filter((item) => item.direction === 'debit').length,
    }),
    [transactions],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([walletSummaryQuery.refetch(), transactionsQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const isInitialLoading =
    walletSummaryQuery.isLoading && !walletSummary && transactionsQuery.isLoading;

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Transaction History" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading your transactions...
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        >
          <View className="mt-3 flex-row gap-3">
            <View className="flex-1 rounded-2xl border border-border/30 bg-background/80 px-4 py-4">
              <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                Available
              </Text>
              <Text className="mt-2 text-xl font-bold text-foreground">
                {formatWalletCredits(walletSummary?.wallet.availableBalanceCredits ?? 0)}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl border border-border/30 bg-background/80 px-4 py-4">
              <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                Credit Entries
              </Text>
              <Text className="mt-2 text-xl font-bold text-foreground">
                {totals.credits}
              </Text>
            </View>
            <View className="flex-1 rounded-2xl border border-border/30 bg-background/80 px-4 py-4">
              <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                Debit Entries
              </Text>
              <Text className="mt-2 text-xl font-bold text-foreground">
                {totals.debits}
              </Text>
            </View>
          </View>

          <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
              <Text className="mb-2 text-base font-semibold text-foreground">
                All Wallet Activity
              </Text>
              <Text className="mb-4 text-xs leading-5 text-muted-foreground">
                Every credit, spend, transfer, refund, and expiry is recorded here so your Catcher Wallet stays transparent.
              </Text>

              {transactions.length > 0 ? (
                transactions.map((transaction, index) => {
                  const meta = getWalletTransactionMeta(
                    transaction.type,
                    transaction.direction,
                  );

                  return (
                    <View
                      key={transaction.id}
                      className={`flex-row items-start py-4 ${
                        index === transactions.length - 1 ? '' : 'border-b border-border/20'
                      }`}
                    >
                      <View
                        className="mr-3 h-11 w-11 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: `${meta.accentColor}18` }}
                      >
                        <Ionicons
                          name={meta.icon as keyof typeof Ionicons.glyphMap}
                          size={18}
                          color={meta.accentColor}
                        />
                      </View>

                      <View className="flex-1 pr-3">
                        <View className="flex-row items-center justify-between">
                          <Text className="text-sm font-semibold text-foreground">
                            {meta.label}
                          </Text>
                          <Text
                            className="text-sm font-semibold"
                            style={{ color: meta.accentColor }}
                          >
                            {meta.amountPrefix}
                            {formatWalletCredits(transaction.amountCredits)}
                          </Text>
                        </View>

                        <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                          {transaction.description || 'Catcher Wallet activity'}
                        </Text>

                        <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-2">
                          <Text className="text-[11px] text-muted-foreground">
                            {formatWalletDate(transaction.createdAt, true)}
                          </Text>
                          <Text className="text-[11px] text-muted-foreground">
                            Balance after: {formatWalletCredits(transaction.balanceAfterCredits)}
                          </Text>
                          {transaction.expiresAt ? (
                            <Text className="text-[11px] text-amber-600">
                              Expires {formatWalletDate(transaction.expiresAt)}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  );
                })
              ) : (
                <View className="rounded-2xl bg-muted/20 px-4 py-5">
                  <Text className="text-sm font-medium text-foreground">
                    No transactions yet
                  </Text>
                  <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                    As soon as your wallet receives referral bonuses, transfers, or wallet-based registrations, the history will appear here.
                  </Text>
                </View>
              )}
            </BlurView>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
