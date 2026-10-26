import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronsUpDown } from 'lucide-react-native';
import { Avatar, Text } from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { useSession } from '@/contexts/session-context';
import { useThemedColors } from '@/hooks/useThemedColors';

/** Shows the active account; opens the switcher when the user has a business. */
export function AccountChip() {
  const { colors } = useThemedColors();
  const { user } = useSession();
  const { active, context } = useActiveAccount();

  const personalName =
    context?.personal.name || user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email || 'You';
  const isBusiness = active.kind === 'business';
  const name = isBusiness ? active.name : personalName;
  const hasChoices = (context?.businesses.length ?? 0) > 0;

  const content = (
    <View className="flex-row items-center" style={{ gap: 10 }}>
      <Avatar name={name} uri={isBusiness ? active.logoUrl : user?.image_url} size={36} />
      <View style={{ maxWidth: 190 }}>
        <Text variant="caption" tone="muted" maxFontSizeMultiplier={1.3}>
          {isBusiness ? 'Business account' : 'Personal account'}
        </Text>
        <Text variant="subhead" numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {name}
        </Text>
      </View>
      {hasChoices ? <ChevronsUpDown size={16} color={colors.mutedForeground} /> : null}
    </View>
  );

  if (!hasChoices) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isBusiness ? 'Business' : 'Personal'} account, ${name}`}
      accessibilityHint="Switch between your personal and business accounts"
      hitSlop={6}
      className="min-h-[44px] justify-center active:opacity-70"
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        router.push('/business/switch');
      }}
    >
      {content}
    </Pressable>
  );
}
