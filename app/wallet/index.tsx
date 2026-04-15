import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import StackHeader from '@/components/header.stack';
import { formatWalletCredits } from '@/lib/checkout-artifacts';
import {
  calculateReferralProgress,
  formatWalletDate,
  getWalletTransactionMeta,
} from '@/lib/wallet-ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import {
  useGetWalletSummary,
  useGetWalletTransactions,
} from '@/services/api-hooks';

const WalletActionTile = ({
  icon,
  title,
  subtitle,
  onPress,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  accent: string;
}) => (
  <Pressable
    onPress={onPress}
    className="flex-1 rounded-2xl border border-border/30 bg-background/80 px-4 py-4"
  >
    <View
      className="mb-3 h-11 w-11 items-center justify-center rounded-2xl"
      style={{ backgroundColor: `${accent}20` }}
    >
      <Ionicons name={icon} size={20} color={accent} />
    </View>
    <Text className="text-sm font-semibold text-foreground">{title}</Text>
    <Text className="mt-1 text-xs leading-5 text-muted-foreground">{subtitle}</Text>
  </Pressable>
);

const RecentActivityRow = ({
  type,
  direction,
  amountCredits,
  description,
  createdAt,
}: {
  type: Parameters<typeof getWalletTransactionMeta>[0];
  direction: Parameters<typeof getWalletTransactionMeta>[1];
  amountCredits: number;
  description: string | null;
  createdAt: string;
}) => {
  const transactionMeta = getWalletTransactionMeta(type, direction);

  return (
    <View className="flex-row items-center border-b border-border/20 py-4">
      <View
        className="mr-3 h-11 w-11 items-center justify-center rounded-2xl"
        style={{ backgroundColor: `${transactionMeta.accentColor}18` }}
      >
        <Ionicons
          name={transactionMeta.icon as keyof typeof Ionicons.glyphMap}
          size={18}
          color={transactionMeta.accentColor}
        />
      </View>

      <View className="flex-1 pr-3">
        <Text className="text-sm font-semibold text-foreground">{transactionMeta.label}</Text>
        <Text className="mt-1 text-xs leading-5 text-muted-foreground">
          {description || 'Catcher Wallet activity'}
        </Text>
        <Text className="mt-1 text-[11px] text-muted-foreground">
          {formatWalletDate(createdAt, true)}
        </Text>
      </View>

      <Text
        className="text-sm font-semibold"
        style={{ color: transactionMeta.accentColor }}
      >
        {transactionMeta.amountPrefix}
        {formatWalletCredits(amountCredits)}
      </Text>
    </View>
  );
};

export default function WalletHomeScreen() {
  const { theme, colors } = useThemedColors();
  const [refreshing, setRefreshing] = useState(false);

  const walletSummaryQuery = useGetWalletSummary();
  const recentTransactionsQuery = useGetWalletTransactions({ limit: 5 });

  const walletSummary = walletSummaryQuery.data?.data ?? null;
  const recentTransactions = recentTransactionsQuery.data?.data ?? [];

  const nextMilestone = walletSummary?.referral.nextMilestone ?? null;
  const referralProgress = useMemo(() => {
    if (!walletSummary?.referral) return 0;
    if (!nextMilestone) return 100;
    return calculateReferralProgress(
      walletSummary.referral.qualifiedReferralCount,
      nextMilestone.target,
    );
  }, [nextMilestone, walletSummary?.referral]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        walletSummaryQuery.refetch(),
        recentTransactionsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const isInitialLoading =
    walletSummaryQuery.isLoading && !walletSummary && recentTransactionsQuery.isLoading;

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Catcher Wallet" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading your wallet...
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
          <LinearGradient
            colors={
              theme === 'dark'
                ? ['#0f172a', '#1d4ed8', '#0f766e']
                : ['#1d4ed8', '#3b82f6', '#14b8a6']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 28, padding: 22, marginTop: 12 }}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-4">
                <Text className="text-xs font-semibold uppercase tracking-[1.6px] text-white/75">
                  Available Balance
                </Text>
                <Text className="mt-2 text-3xl font-bold text-white">
                  {formatWalletCredits(walletSummary?.wallet.availableBalanceCredits ?? 0)}
                </Text>
                <Text className="mt-2 text-sm leading-6 text-white/80">
                  Spend credits on new registrations, premium features, theft alert boosts, and transfers to family.
                </Text>
              </View>

              <View className="h-14 w-14 items-center justify-center rounded-3xl bg-white/15">
                <Ionicons name="wallet-outline" size={28} color="#ffffff" />
              </View>
            </View>

            <View className="mt-5 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-white/12 px-4 py-3">
                <Text className="text-[11px] uppercase tracking-[1.4px] text-white/70">
                  Pending
                </Text>
                <Text className="mt-1 text-lg font-semibold text-white">
                  {formatWalletCredits(walletSummary?.wallet.pendingBalanceCredits ?? 0)}
                </Text>
              </View>

              <View className="flex-1 rounded-2xl bg-white/12 px-4 py-3">
                <Text className="text-[11px] uppercase tracking-[1.4px] text-white/70">
                  Expiring Soon
                </Text>
                <Text className="mt-1 text-lg font-semibold text-white">
                  {formatWalletCredits(walletSummary?.wallet.scheduledExpiringCredits ?? 0)}
                </Text>
              </View>
            </View>

            <Text className="mt-3 text-xs text-white/70">
              Credits expire after 12 months if unused.
            </Text>
          </LinearGradient>

          <View className="mt-6">
            <Text className="mb-3 text-xs font-medium uppercase tracking-[1.4px] text-muted-foreground">
              Quick Actions
            </Text>
            <View className="flex-row gap-3">
              <WalletActionTile
                icon="paper-plane-outline"
                title="Transfer"
                subtitle="Send credits to family and friends."
                onPress={() => router.push('/wallet/transfer' as any)}
                accent="#0ea5e9"
              />
              <WalletActionTile
                icon="people-outline"
                title="Referrals"
                subtitle="Share your code and grow your wallet."
                onPress={() => router.push('/wallet/referrals' as any)}
                accent="#8b5cf6"
              />
            </View>

            <View className="mt-3">
              <View className="flex-row gap-3">
                <WalletActionTile
                  icon="receipt-outline"
                  title="Billing History"
                  subtitle="Review receipts for completed plan payments."
                  onPress={() => router.push('/wallet/receipts' as any)}
                  accent="#f97316"
                />
                <WalletActionTile
                  icon="albums-outline"
                  title="Subscriptions"
                  subtitle="View current and past property coverage plans."
                  onPress={() => router.push('/wallet/subscriptions' as any)}
                  accent="#14b8a6"
                />
              </View>
            </View>

            <View className="mt-3">
              <WalletActionTile
                icon="swap-horizontal-outline"
                title="Transaction History"
                subtitle="Track every credit, spend, expiry, and transfer."
                onPress={() => router.push('/wallet/transactions' as any)}
                accent="#8b5cf6"
              />
            </View>
          </View>

          <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15">
                    <Ionicons name="rocket-outline" size={18} color="#8b5cf6" />
                  </View>
                  <View>
                    <Text className="text-base font-semibold text-foreground">
                      Referral Progress
                    </Text>
                    <Text className="mt-1 text-xs text-muted-foreground">
                      {walletSummary?.referral.qualifiedReferralCount ?? 0} valid referrals so far
                    </Text>
                  </View>
                </View>
                <Pressable onPress={() => router.push('/wallet/referrals' as any)}>
                  <Text className="text-xs font-semibold text-primary">Open</Text>
                </Pressable>
              </View>

              <View className="mt-4 h-3 overflow-hidden rounded-full bg-muted/40">
                <View
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${referralProgress}%` }}
                />
              </View>

              <View className="mt-3 flex-row items-center justify-between">
                <Text className="text-xs text-muted-foreground">
                  {nextMilestone
                    ? `${nextMilestone.referralsRemaining} referrals to go`
                    : 'All referral milestones unlocked'}
                </Text>
                <Text className="text-xs font-semibold text-foreground">
                  {nextMilestone
                    ? `${formatWalletCredits(nextMilestone.rewardCredits)} next`
                    : 'Ambassador earned'}
                </Text>
              </View>
            </BlurView>
          </View>

          <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15">
                    <Ionicons name="ribbon-outline" size={18} color="#f59e0b" />
                  </View>
                  <View>
                    <Text className="text-base font-semibold text-foreground">
                      Badge Status
                    </Text>
                    <Text className="mt-1 text-xs text-muted-foreground">
                      {walletSummary?.badgeStatus.catcherAmbassador
                        ? 'Catcher Ambassador unlocked'
                        : 'Reach 100 valid referrals to unlock'}
                    </Text>
                  </View>
                </View>
                <View
                  className={`rounded-full px-3 py-1 ${
                    walletSummary?.badgeStatus.catcherAmbassador
                      ? 'bg-amber-500/15'
                      : 'bg-muted/50'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      walletSummary?.badgeStatus.catcherAmbassador
                        ? 'text-amber-600'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {walletSummary?.badgeStatus.catcherAmbassador ? 'Unlocked' : 'Locked'}
                  </Text>
                </View>
              </View>

              <Text className="mt-4 text-xs leading-6 text-muted-foreground">
                {walletSummary?.badgeStatus.awardedAt
                  ? `Awarded on ${formatWalletDate(walletSummary.badgeStatus.awardedAt)}`
                  : 'Ambassador status appears here once your referral network reaches the final milestone.'}
              </Text>
            </BlurView>
          </View>

          <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-base font-semibold text-foreground">
                  Recent Activity
                </Text>
                <Pressable onPress={() => router.push('/wallet/transactions' as any)}>
                  <Text className="text-xs font-semibold text-primary">See all</Text>
                </Pressable>
              </View>

              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction, index) => (
                  <View
                    key={transaction.id}
                    className={index === recentTransactions.length - 1 ? 'border-b-0' : ''}
                  >
                    <RecentActivityRow
                      type={transaction.type}
                      direction={transaction.direction}
                      amountCredits={transaction.amountCredits}
                      description={transaction.description}
                      createdAt={transaction.createdAt}
                    />
                  </View>
                ))
              ) : (
                <View className="rounded-2xl bg-muted/20 px-4 py-5">
                  <Text className="text-sm font-medium text-foreground">
                    No wallet activity yet
                  </Text>
                  <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                    Referral rewards, transfers, and wallet payments will start appearing here as soon as you use them.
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
