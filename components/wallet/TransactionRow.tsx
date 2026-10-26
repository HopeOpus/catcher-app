import React from 'react';
import { View } from 'react-native';
import {
  ArrowDownLeft,
  Clock,
  Gift,
  Megaphone,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';
import { IconTile, Text, type IconTone } from '@/components/ui';
import { getWalletTransactionMeta } from '@/lib/wallet-ui';
import { cn, formatDate, formatNumber } from '@/lib/utils';
import type { WalletTransactionRecord, WalletTransactionType } from '@/types/mobile-api';

const ICONS: Record<WalletTransactionType, LucideIcon> = {
  referralBonus: Users,
  milestoneBonus: Trophy,
  promotionBonus: Gift,
  giftReceived: ArrowDownLeft,
  giftSent: Send,
  registrationSpend: ShieldCheck,
  premiumFeatureSpend: Sparkles,
  theftAlertBoostSpend: Megaphone,
  expiryDebit: Clock,
  adminAdjustment: Wrench,
  manualGrant: Gift,
  manualReversal: RefreshCw,
  transferReversal: RefreshCw,
  registrationRefund: RefreshCw,
};

export function TransactionRow({ transaction }: { transaction: WalletTransactionRecord }) {
  const meta = getWalletTransactionMeta(transaction.type, transaction.direction);
  const credit = transaction.direction === 'credit';
  const tone: IconTone = transaction.type === 'expiryDebit' ? 'neutral' : credit ? 'success' : 'brand';

  return (
    <View
      className="min-h-[60px] flex-row items-center px-4 py-3"
      style={{ gap: 12 }}
      accessible
      accessibilityLabel={`${meta.label}, ${credit ? 'plus' : 'minus'} ${transaction.amountCredits} credits, ${formatDate(transaction.createdAt)}`}
    >
      <IconTile icon={ICONS[transaction.type] ?? Gift} tone={tone} size={36} />
      <View className="flex-1">
        <Text variant="callout" className="font-medium" numberOfLines={1}>
          {meta.label}
        </Text>
        <Text variant="footnote" tone="muted" numberOfLines={2}>
          {transaction.description || formatDate(transaction.createdAt)}
        </Text>
      </View>
      <View className="items-end">
        <Text
          variant="callout"
          className={cn('font-semibold', credit ? 'text-success' : 'text-foreground')}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {credit ? '+' : '−'}
          {formatNumber(transaction.amountCredits)}
        </Text>
        <Text variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {formatNumber(transaction.balanceAfterCredits)} left
        </Text>
      </View>
    </View>
  );
}
