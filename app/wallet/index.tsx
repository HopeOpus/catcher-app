import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Award, Gift, History, Send, Wallet as WalletIcon } from 'lucide-react-native';
import { TransactionRow } from '@/components/wallet/TransactionRow';
import { Badge, Card, EmptyState, ErrorState, ScrollBody, SectionHeader, Skeleton, Text } from '@/components/ui';
import { useGetWalletSummary, useGetWalletTransactions } from '@/services/api-hooks';
import { calculateReferralProgress } from '@/lib/wallet-ui';
import { formatDate, formatNumber } from '@/lib/utils';

const PANEL = '#0F2651';

function Action({ icon: Icon, label, onPress }: { icon: typeof Send; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-1 items-center rounded-2xl bg-white/10 py-3 active:bg-white/20"
      style={{ gap: 6 }}
    >
      <Icon size={20} color="#FFFFFF" />
      <Text variant="footnote" className="font-semibold text-white" maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function WalletScreen() {
  const summaryQuery = useGetWalletSummary();
  const transactionsQuery = useGetWalletTransactions({ limit: 5 });

  const summary = summaryQuery.data?.data;
  const wallet = summary?.wallet;
  const referral = summary?.referral;
  const next = referral?.nextMilestone ?? null;
  const transactions = transactionsQuery.data?.data ?? [];
  const progress = referral && next ? calculateReferralProgress(referral.qualifiedReferralCount, next.target) : 100;

  const refetch = () => {
    summaryQuery.refetch();
    transactionsQuery.refetch();
  };

  return (
    <ScrollBody refreshing={summaryQuery.isRefetching} onRefresh={refetch}>
      {summaryQuery.data?.error ? <ErrorState className="mt-2" title="Couldn't load your wallet" onRetry={refetch} /> : null}

      <View className="mt-2 rounded-3xl p-5" style={{ backgroundColor: PANEL }}>
        <Text variant="footnote" className="text-white/70">
          Available balance
        </Text>
        {summaryQuery.isLoading ? (
          <View className="mt-2 h-11 w-40 rounded-lg bg-white/10" />
        ) : (
          <Text
            variant="display"
            className="mt-1 text-white"
            style={{ fontVariant: ['tabular-nums'] }}
            accessibilityLabel={`${wallet?.availableBalanceCredits ?? 0} credits available`}
          >
            {formatNumber(wallet?.availableBalanceCredits)}
            <Text variant="title2" className="text-white/70">
              {' '}credits
            </Text>
          </Text>
        )}
        <View className="mt-4 flex-row" style={{ gap: 20 }}>
          <View>
            <Text variant="caption" className="text-white/60">
              Pending
            </Text>
            <Text variant="subhead" className="text-white" style={{ fontVariant: ['tabular-nums'] }}>
              {formatNumber(wallet?.pendingBalanceCredits)}
            </Text>
          </View>
          <View>
            <Text variant="caption" className="text-white/60">
              Expiring in {wallet?.expiringWindowDays ?? 30} days
            </Text>
            <Text variant="subhead" className="text-white" style={{ fontVariant: ['tabular-nums'] }}>
              {formatNumber(wallet?.scheduledExpiringCredits)}
            </Text>
          </View>
        </View>
        <View className="mt-5 flex-row" style={{ gap: 10 }}>
          <Action icon={Send} label="Send" onPress={() => router.push('/wallet/transfer')} />
          <Action icon={Gift} label="Refer" onPress={() => router.push('/wallet/referrals')} />
          <Action icon={History} label="Activity" onPress={() => router.push('/wallet/transactions')} />
        </View>
      </View>

      <Text variant="footnote" tone="muted" className="mt-3">
        Use credits to register property and for premium features. Credits can't be withdrawn as cash and expire after 12
        months unused.
      </Text>

      <SectionHeader title="Referral rewards" />
      <Pressable accessibilityRole="button" onPress={() => router.push('/wallet/referrals')} className="active:opacity-80">
        <Card>
          {summaryQuery.isLoading ? (
            <Skeleton height={60} />
          ) : (
            <>
              <View className="flex-row items-center justify-between">
                <Text variant="subhead">
                  {formatNumber(referral?.qualifiedReferralCount)} qualified{' '}
                  {referral?.qualifiedReferralCount === 1 ? 'referral' : 'referrals'}
                </Text>
                {summary?.badgeStatus.catcherAmbassador ? <Badge label="Ambassador" tone="brand" icon={Award} /> : null}
              </View>
              <View className="mt-3 h-2 overflow-hidden rounded-full bg-muted" accessibilityLabel={`${progress}% to next milestone`}>
                <View className="h-full rounded-full bg-brand" style={{ width: `${progress}%` }} />
              </View>
              <Text variant="footnote" tone="muted" className="mt-2">
                {next
                  ? `${next.referralsRemaining} more to earn ${next.rewardCredits} credits${next.badgeName ? ` and the ${next.badgeName} badge` : ''}.`
                  : 'Every milestone reached. Thank you for growing Catcher.'}
              </Text>
            </>
          )}
        </Card>
      </Pressable>

      <SectionHeader
        title="Recent activity"
        action={
          transactions.length > 0 ? (
            <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/wallet/transactions')}>
              <Text variant="callout" tone="brand" className="font-semibold">
                See all
              </Text>
            </Pressable>
          ) : null
        }
      />
      {transactionsQuery.isLoading ? (
        <Skeleton height={180} radius={16} />
      ) : transactions.length === 0 ? (
        <EmptyState icon={WalletIcon} title="No credit activity yet" message="Credits you earn, receive or spend appear here." />
      ) : (
        <Card padded={false}>
          {transactions.map((transaction, index) => (
            <View key={transaction.id}>
              {index > 0 ? <View className="ml-[64px] h-px bg-border" /> : null}
              <TransactionRow transaction={transaction} />
            </View>
          ))}
        </Card>
      )}

      {wallet?.lastTransactionAt ? (
        <Text variant="caption" tone="muted" className="mt-4 text-center">
          Last activity {formatDate(wallet.lastTransactionAt)}
        </Text>
      ) : null}
    </ScrollBody>
  );
}
