import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';

import StackHeader from '@/components/header.stack';
import { formatWalletCredits } from '@/lib/checkout-artifacts';
import {
  buildReferralDeepLink,
  buildReferralShareMessage,
  buildReferralShareableLink,
  calculateReferralProgress,
  formatWalletDate,
  milestoneAwardedAt,
  REFERRAL_MILESTONES,
  sumCredits,
} from '@/lib/wallet-ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import {
  useGetReferralSummary,
  useGetWalletTransactions,
} from '@/services/api-hooks';

export default function ReferralScreen() {
  const { theme, colors } = useThemedColors();
  const [refreshing, setRefreshing] = useState(false);

  const referralSummaryQuery = useGetReferralSummary();
  const referralBonusQuery = useGetWalletTransactions({
    type: 'referralBonus',
    limit: 200,
  });
  const milestoneBonusQuery = useGetWalletTransactions({
    type: 'milestoneBonus',
    limit: 200,
  });

  const referralSummary = referralSummaryQuery.data?.data ?? null;
  const referralCode = referralSummary?.referralCode ?? null;
  const shareableLink =
    referralSummary?.shareableLink ??
    (referralCode ? buildReferralShareableLink(referralCode) : null);
  const deepLink =
    referralSummary?.deepLink ??
    (referralCode ? buildReferralDeepLink(referralCode) : null);

  const earnedReferralCredits = useMemo(
    () =>
      sumCredits(referralBonusQuery.data?.data) +
      sumCredits(milestoneBonusQuery.data?.data),
    [milestoneBonusQuery.data?.data, referralBonusQuery.data?.data],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        referralSummaryQuery.refetch(),
        referralBonusQuery.refetch(),
        milestoneBonusQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const shareReferralLink = async () => {
    if (!referralCode || !shareableLink) {
      return;
    }

    await Share.share({
      message: buildReferralShareMessage(referralCode, shareableLink),
    });
  };

  const nextMilestone = referralSummary?.nextMilestone ?? null;
  const progressPct = nextMilestone
    ? calculateReferralProgress(
        referralSummary?.qualifiedReferralCount ?? 0,
        nextMilestone.target,
      )
    : 100;

  const isInitialLoading =
    referralSummaryQuery.isLoading &&
    !referralSummary;
  const referralErrorMessage =
    (typeof referralSummaryQuery.data?.error === 'object' &&
    referralSummaryQuery.data?.error &&
    'message' in referralSummaryQuery.data.error
      ? referralSummaryQuery.data.error.message as string | undefined
      : null) ??
    (referralSummaryQuery.error instanceof Error ? referralSummaryQuery.error.message : null);

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Referrals" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading your referral hub...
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
          {referralErrorMessage ? (
            <View className="mt-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-4">
              <Text className="text-sm font-semibold text-destructive">Referral hub unavailable</Text>
              <Text className="mt-1 text-xs leading-5 text-destructive/80">
                {referralErrorMessage}
              </Text>
            </View>
          ) : null}

          <View className="mt-3 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
                <View className="flex-row flex-wrap items-start justify-between gap-3">
                  <View className="min-w-0 flex-1 flex-row items-center">
                    <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15">
                      <Ionicons name="people-outline" size={20} color="#8b5cf6" />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="text-base font-semibold text-foreground">
                        Your Referral Identity
                      </Text>
                    <Text className="mt-1 text-xs text-muted-foreground">
                      Share this with friends and family who need Catcher.
                    </Text>
                  </View>
                </View>

                  <Pressable
                    onPress={shareReferralLink}
                    disabled={!referralCode || !shareableLink}
                    className={`self-start rounded-full px-4 py-2 ${
                      referralCode && shareableLink ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        referralCode && shareableLink
                          ? 'text-primary-foreground'
                          : 'text-muted-foreground'
                      }`}
                    >
                      Share
                    </Text>
                  </Pressable>
                </View>

              <View className="mt-5 rounded-2xl border border-border/30 bg-background/70 px-4 py-4">
                <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                  Referral Code
                </Text>
                <Text selectable className="mt-2 text-2xl font-bold text-foreground">
                  {referralCode ?? 'Loading'}
                </Text>
              </View>

              <View className="mt-3 rounded-2xl border border-border/30 bg-background/70 px-4 py-4">
                <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                  Shareable Link
                </Text>
                <Text selectable className="mt-2 text-xs leading-6 text-foreground">
                  {shareableLink ?? 'Generating link...'}
                </Text>
              </View>

              <View className="mt-3 rounded-2xl border border-border/30 bg-background/70 px-4 py-4">
                <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                  App Deep Link
                </Text>
                <Text selectable className="mt-2 text-xs leading-6 text-foreground">
                  {deepLink ?? 'Preparing app link...'}
                </Text>
              </View>

              <View className="mt-4 flex-row gap-3">
                <View className="flex-1 rounded-2xl bg-violet-500/10 px-4 py-4">
                  <Text className="text-[11px] uppercase tracking-[1.4px] text-violet-700">
                    Valid Referrals
                  </Text>
                  <Text className="mt-2 text-2xl font-bold text-foreground">
                    {referralSummary?.qualifiedReferralCount ?? 0}
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl bg-emerald-500/10 px-4 py-4">
                  <Text className="text-[11px] uppercase tracking-[1.4px] text-emerald-700">
                    Earned Credits
                  </Text>
                  <Text className="mt-2 text-2xl font-bold text-foreground">
                    {formatWalletCredits(earnedReferralCredits)}
                  </Text>
                </View>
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
                <Text className="text-base font-semibold text-foreground">
                  Referral Progress Tracker
                </Text>
                <Text className="text-xs font-semibold text-primary">
                  {nextMilestone
                    ? `${nextMilestone.referralsRemaining} left`
                    : 'All unlocked'}
                </Text>
              </View>

              <View className="mt-4 h-3 overflow-hidden rounded-full bg-muted/40">
                <View
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${progressPct}%` }}
                />
              </View>

              <Text className="mt-3 text-xs leading-6 text-muted-foreground">
                {nextMilestone
                  ? `Next reward: ${formatWalletCredits(nextMilestone.rewardCredits)} at ${nextMilestone.target} valid referrals.`
                  : 'You have unlocked every referral milestone available right now.'}
              </Text>

              <View className="mt-5 gap-3">
                {REFERRAL_MILESTONES.map((milestone) => {
                  const awardedAt = referralSummary
                    ? milestoneAwardedAt(referralSummary, milestone.awardField)
                    : null;
                  const isUnlocked =
                    Boolean(awardedAt) ||
                    (referralSummary?.qualifiedReferralCount ?? 0) >= milestone.target;

                  return (
                    <View
                      key={milestone.target}
                      className={`rounded-2xl border px-4 py-4 ${
                        isUnlocked
                          ? 'border-emerald-500/30 bg-emerald-500/10'
                          : 'border-border/30 bg-background/70'
                      }`}
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-1 pr-3">
                          <Text className="text-sm font-semibold text-foreground">
                            {milestone.target} referrals
                          </Text>
                          <Text className="mt-1 text-xs text-muted-foreground">
                            {milestone.title}
                            {milestone.badgeName ? ` + ${milestone.badgeName}` : ''}
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className="text-sm font-semibold text-foreground">
                            {formatWalletCredits(milestone.rewardCredits)}
                          </Text>
                          <Text
                            className={`mt-1 text-[11px] font-medium ${
                              isUnlocked ? 'text-emerald-600' : 'text-muted-foreground'
                            }`}
                          >
                            {isUnlocked ? 'Unlocked' : 'Locked'}
                          </Text>
                        </View>
                      </View>

                      {awardedAt ? (
                        <Text className="mt-2 text-[11px] text-muted-foreground">
                          Awarded on {formatWalletDate(awardedAt)}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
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
                <Text className="text-base font-semibold text-foreground">
                  Badge Status
                </Text>
                <View
                  className={`rounded-full px-3 py-1 ${
                    referralSummary?.badgeStatus.catcherAmbassador
                      ? 'bg-amber-500/15'
                      : 'bg-muted/40'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      referralSummary?.badgeStatus.catcherAmbassador
                        ? 'text-amber-600'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {referralSummary?.badgeStatus.catcherAmbassador
                      ? 'Catcher Ambassador'
                      : 'Locked'}
                  </Text>
                </View>
              </View>

              <Text className="mt-3 text-sm font-medium text-foreground">
                {referralSummary?.badgeStatus.catcherAmbassador
                  ? 'You have earned the Catcher Ambassador badge.'
                  : 'Reach 100 valid referrals to unlock the Catcher Ambassador badge.'}
              </Text>

              <Text className="mt-2 text-xs leading-6 text-muted-foreground">
                {referralSummary?.badgeStatus.awardedAt
                  ? `Awarded on ${formatWalletDate(referralSummary.badgeStatus.awardedAt)}`
                  : 'Your badge state will update automatically as milestone rewards are unlocked.'}
              </Text>

              <Pressable
                onPress={() => router.push('/wallet/transfer' as any)}
                className="mt-5 rounded-2xl bg-primary px-4 py-4"
              >
                <Text className="text-center text-sm font-semibold text-primary-foreground">
                  Send Credits To Family
                </Text>
              </Pressable>
            </BlurView>
          </View>

          {referralSummary?.referralSource ? (
            <View className="mt-6 overflow-hidden rounded-3xl border border-border/30">
              <BlurView
                intensity={theme === 'dark' ? 28 : 45}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={{ padding: 20 }}
              >
                <Text className="text-base font-semibold text-foreground">
                  Your Referral Source
                </Text>
                <Text className="mt-2 text-xs leading-6 text-muted-foreground">
                  You joined through code {referralSummary.referralSource.referralCodeUsed}. Status:{' '}
                  {referralSummary.referralSource.status}.
                </Text>
              </BlurView>
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
