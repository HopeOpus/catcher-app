import type {
  ReferralSummaryRecord,
  WalletTransactionDirection,
  WalletTransactionRecord,
  WalletTransactionType,
} from '@/types/mobile-api';

export const REFERRAL_MILESTONES = [
  {
    target: 5,
    rewardCredits: 7,
    badgeName: null,
    title: 'First Circle',
    awardField: 'milestone5AwardedAt',
  },
  {
    target: 20,
    rewardCredits: 30,
    badgeName: null,
    title: 'Trusted Network',
    awardField: 'milestone20AwardedAt',
  },
  {
    target: 100,
    rewardCredits: 200,
    badgeName: 'Catcher Ambassador',
    title: 'Ambassador Tier',
    awardField: 'milestone100AwardedAt',
  },
] as const;

type MilestoneAwardField = (typeof REFERRAL_MILESTONES)[number]['awardField'];

type ReferralMilestoneShape = Pick<ReferralSummaryRecord, 'qualifiedReferralCount' | 'milestones'>;

export function formatWalletDate(value: string | null | undefined, withTime = false): string {
  if (!value) return 'Not available';

  return new Date(value).toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime
      ? {
          hour: 'numeric',
          minute: '2-digit',
        }
      : {}),
  });
}

export function getWalletTransactionMeta(
  type: WalletTransactionType,
  direction: WalletTransactionDirection,
): {
  label: string;
  icon: string;
  accentColor: string;
  amountPrefix: '+' | '-';
} {
  const debitAccent = '#f97316';
  const creditAccent = '#10b981';

  switch (type) {
    case 'referralBonus':
      return { label: 'Referral Bonus', icon: 'people-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'milestoneBonus':
      return { label: 'Milestone Bonus', icon: 'trophy-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'promotionBonus':
      return { label: 'Promotion Bonus', icon: 'gift-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'giftReceived':
      return { label: 'Credits Received', icon: 'download-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'giftSent':
      return { label: 'Credits Sent', icon: 'paper-plane-outline', accentColor: debitAccent, amountPrefix: '-' };
    case 'registrationSpend':
      return { label: 'Registration Spend', icon: 'shield-checkmark-outline', accentColor: debitAccent, amountPrefix: '-' };
    case 'premiumFeatureSpend':
      return { label: 'Premium Feature', icon: 'sparkles-outline', accentColor: debitAccent, amountPrefix: '-' };
    case 'theftAlertBoostSpend':
      return { label: 'Theft Alert Boost', icon: 'megaphone-outline', accentColor: debitAccent, amountPrefix: '-' };
    case 'expiryDebit':
      return { label: 'Expired Credits', icon: 'time-outline', accentColor: '#ef4444', amountPrefix: '-' };
    case 'adminAdjustment':
      return {
        label: direction === 'credit' ? 'Admin Credit' : 'Admin Debit',
        icon: 'settings-outline',
        accentColor: direction === 'credit' ? creditAccent : debitAccent,
        amountPrefix: direction === 'credit' ? '+' : '-',
      };
    case 'manualGrant':
      return { label: 'Manual Grant', icon: 'add-circle-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'manualReversal':
      return { label: 'Manual Reversal', icon: 'swap-horizontal-outline', accentColor: debitAccent, amountPrefix: '-' };
    case 'transferReversal':
      return { label: 'Transfer Reversal', icon: 'refresh-outline', accentColor: creditAccent, amountPrefix: '+' };
    case 'registrationRefund':
      return { label: 'Registration Refund', icon: 'reload-outline', accentColor: creditAccent, amountPrefix: '+' };
    default:
      return {
        label: direction === 'credit' ? 'Credit Activity' : 'Debit Activity',
        icon: direction === 'credit' ? 'add-outline' : 'remove-outline',
        accentColor: direction === 'credit' ? creditAccent : debitAccent,
        amountPrefix: direction === 'credit' ? '+' : '-',
      };
  }
}

export function calculateReferralProgress(currentCount: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((currentCount / target) * 100)));
}

export function milestoneAwardedAt(
  summary: ReferralMilestoneShape,
  awardField: MilestoneAwardField,
): string | null {
  return summary.milestones[awardField] ?? null;
}

export function sumCredits(transactions: WalletTransactionRecord[] | undefined): number {
  return (transactions ?? []).reduce((total, transaction) => total + transaction.amountCredits, 0);
}

export function buildReferralShareMessage(referralCode: string, shareableLink: string): string {
  return [
    'Join me on Catcher and protect the things that matter most.',
    '',
    `Use my referral code: ${referralCode}`,
    shareableLink,
    '',
    'Complete your first paid or credit-backed registration checkout to qualify the referral.',
  ].join('\n');
}

export function buildReferralShareableLink(referralCode: string): string {
  return `https://www.catchersecurities.com/r/${encodeURIComponent(referralCode)}`;
}

export function buildReferralDeepLink(referralCode: string): string {
  return `catcherapp://auth/register?ref=${encodeURIComponent(referralCode)}`;
}
