import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Check, Plus } from 'lucide-react-native';
import { Avatar, Text } from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { PERSONAL_ACCOUNT_KEY } from '@/lib/active-account';
import { openWebPage } from '@/lib/web-links';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { BUSINESS_ROLE_LABELS, BUSINESS_VERIFICATION_LABELS } from '@/types/mobile-api';

type Option = { key: string; name: string; detail: string; logoUrl?: string | null };

export default function SwitchAccountSheet() {
  const { colors } = useThemedColors();
  const { context, activeKey, switchAccount, isSwitching } = useActiveAccount();

  const options: Option[] = [
    { key: PERSONAL_ACCOUNT_KEY, name: context?.personal.name || 'Personal account', detail: 'Personal account' },
    ...(context?.businesses ?? []).map((business) => ({
      key: business.businessId,
      name: business.name,
      logoUrl: business.logoUrl,
      detail: `${BUSINESS_ROLE_LABELS[business.role] ?? business.role} · ${BUSINESS_VERIFICATION_LABELS[business.verificationStatus] ?? business.verificationStatus}`,
    })),
  ];

  const choose = async (key: string) => {
    Haptics.selectionAsync().catch(() => {});
    await switchAccount(key);
    router.back();
  };

  return (
    <View className="bg-background px-5 pb-8 pt-2">
      <Text variant="callout" tone="muted" className="mb-4">
        Properties, reports and billing you see follow the account you choose.
      </Text>
      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        {options.map((option, index) => {
          const selected = option.key === activeKey;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ selected, busy: isSwitching }}
              disabled={isSwitching}
              onPress={() => choose(option.key)}
              className={cn('min-h-[64px] flex-row items-center px-4 py-3 active:bg-muted', index > 0 && 'border-t border-border')}
              style={{ gap: 12 }}
            >
              <Avatar name={option.name} uri={option.logoUrl} size={40} />
              <View className="flex-1">
                <Text variant="callout" className="font-semibold" numberOfLines={1}>
                  {option.name}
                </Text>
                <Text variant="footnote" tone="muted" numberOfLines={1}>
                  {option.detail}
                </Text>
              </View>
              {isSwitching && selected ? (
                <ActivityIndicator color={colors.brand} />
              ) : selected ? (
                <Check size={20} color={colors.brand} strokeWidth={2.6} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => openWebPage('/dashboard/business/register')}
        className="mt-4 min-h-[48px] flex-row items-center justify-center active:opacity-70"
        style={{ gap: 8 }}
      >
        <Plus size={18} color={colors.brand} />
        <Text variant="callout" tone="brand" className="font-semibold">
          Register a business
        </Text>
      </Pressable>
    </View>
  );
}
