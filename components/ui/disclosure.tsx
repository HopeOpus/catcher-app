import React, { useState } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { useThemedColors } from '@/hooks/useThemedColors';
import { cn } from '@/lib/utils';
import { Text } from './text';

type DisclosureProps = {
  title: string;
  children: React.ReactNode;
  first?: boolean;
};

/** Expandable row for FAQs. */
export function Disclosure({ title, children, first }: DisclosureProps) {
  const { colors } = useThemedColors();
  const [open, setOpen] = useState(false);

  return (
    <View className={cn(!first && 'border-t border-border')}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen((value) => !value);
        }}
        className="min-h-[52px] flex-row items-center px-4 py-3 active:bg-muted"
        style={{ gap: 12 }}
      >
        <Text variant="callout" className="flex-1 font-medium">
          {title}
        </Text>
        <ChevronDown size={18} color={colors.mutedForeground} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>
      {open ? <View className="px-4 pb-4">{children}</View> : null}
    </View>
  );
}
