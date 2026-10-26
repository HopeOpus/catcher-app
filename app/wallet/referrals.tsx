import React, { useMemo } from 'react';
import { Share, View } from 'react-native';
import { Award, Check, Lock, Share2 } from 'lucide-react-native';
import { Badge, Button, Card, ErrorState, ScrollBody, SectionHeader, Skeleton, Text } from '@/components/ui';
import { useGetReferralSummary, useGetWalletTransactions } from '@/services/api-hooks';
import {
  buildReferralShareableLink,
  buildReferralShareMessage,
  calculateReferralProgress,
  milestoneAwardedAt,
  REFERRAL_MILESTONES,
  sumCredits,
} from '@/lib/wallet-ui';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

export default function ReferralsScreen() {
  const { colors } = useThemedColors();
  const summaryQuery = useGetReferralSummary();
  const referralBonus = useGetWalletTransactions({ type: 'referralBonus', limit: 200 });
  const milestoneBonus = useGetWalletTransactions({ type: 'milestoneBonus', limit: 200 });

  const summary = summaryQuery.data?.data ?? null;
  const code = summary?.referralCode ?? null;
  const link = summary?.shareableLink ?? (code ? buildReferralShareableLink(code) : null);
  const count = summary?.qualifiedReferralCount ?? 0;
  const next = summary?.nextMilestone ?? null;
  const earned = useMemo(
    () => sumCredits(referralBonus.data?.data) + sumCredits(milestoneBonus.data?.data),
    [referralBonus.data, milestoneBonus.data]
  );

  const share = () => {
    if (code && link) Share.share({ message: buildReferralShareMessage(code, link) });
  };

  const refetch = () => {
    summaryQuery.refetch();
    referralBonus.refetch();
    milestoneBonus.refetch();
  };

  return (
    <ScrollBody refreshing={summaryQuery.isRefetching} onRefresh={refetch}>
      {summaryQuery.data?.error ? <ErrorState className="mt-2" title="Couldn't load referrals" onRetry={refetch} /> : null}

      <Card className="mt-2 items-center py-6">
        <Text variant="footnote" tone="muted">
          Your referral code
        </Text>
        {summaryQuery.isLoading ? (
          <Skeleton width={180} height={40} className="mt-2" />
        ) : (
          <Text
            variant="display"
            className="mt-1 tracking-widest"
            selectable
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {code ?? '—'}
          </Text>
        )}
        {link ? (
          <Text variant="footnote" tone="brand" className="mt-1" selectable numberOfLines={1}>
            {link.replace(/^https?:\/\//, '')}
          </Text>
        ) : null}
        <Button label="Share invite" icon={Share2} size="lg" className="mt-5 self-stretch" fullWidth disabled={!code} onPress={share} />
      </Card>

      <View className="mt-4 flex-row" style={{ gap: 10 }}>
        <Card className="flex-1">
          <Text variant="metric" style={{ fontVariant: ['tabular-nums'] }}>
            {formatNumber(count)}
          </Text>
          <Text variant="caption" tone="muted" className="mt-1">
            Qualified referrals
          </Text>
        </Card>
        <Card className="flex-1">
          <Text variant="metric" style={{ fontVariant: ['tabular-nums'] }}>
            {formatNumber(earned)}
          </Text>
          <Text variant="caption" tone="muted" className="mt-1">
            Credits earned
          </Text>
        </Card>
      </View>

      <Text variant="footnote" tone="muted" className="mt-3">
        A referral qualifies once the person you invite completes their first paid or credit-backed property registration.
      </Text>

      <SectionHeader title="Milestones" />
      <Card padded={false}>
        {REFERRAL_MILESTONES.map((milestone, index) => {
          const awardedAt = summary ? milestoneAwardedAt(summary, milestone.awardField) : null;
          const reached = !!awardedAt || count >= milestone.target;
          const isNext = next?.target === milestone.target;
          const progress = calculateReferralProgress(count, milestone.target);
          return (
            <View key={milestone.target} className={cn('px-4 py-4', index > 0 && 'border-t border-border')}>
              <View className="flex-row items-center" style={{ gap: 12 }}>
                <View
                  className={cn('h-9 w-9 items-center justify-center rounded-full', reached ? 'bg-success/15' : 'bg-muted')}
                >
                  {reached ? (
                    <Check size={18} color={colors.success} strokeWidth={2.6} />
                  ) : milestone.badgeName ? (
                    <Award size={18} color={colors.mutedForeground} />
                  ) : (
                    <Lock size={16} color={colors.mutedForeground} />
                  )}
                </View>
                <View className="flex-1">
                  <Text variant="subhead">{milestone.title}</Text>
                  <Text variant="footnote" tone="muted">
                    {milestone.target} referrals · {milestone.rewardCredits} credits
                    {milestone.badgeName ? ` + ${milestone.badgeName} badge` : ''}
                  </Text>
                </View>
                {reached ? <Badge label={awardedAt ? formatDate(awardedAt) : 'Reached'} tone="success" /> : null}
              </View>
              {isNext && !reached ? (
                <View className="ml-[48px] mt-3">
                  <View className="h-2 overflow-hidden rounded-full bg-muted">
                    <View className="h-full rounded-full bg-brand" style={{ width: `${progress}%` }} />
                  </View>
                  <Text variant="caption" tone="muted" className="mt-1.5">
                    {next?.referralsRemaining} to go
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </Card>

      {summary?.referralSource ? (
        <Text variant="footnote" tone="muted" className="mt-5 text-center">
          You joined with code {summary.referralSource.referralCodeUsed} on {formatDate(summary.referralSource.attachedAt)}.
        </Text>
      ) : null}
    </ScrollBody>
  );
}
