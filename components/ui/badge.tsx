import React from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Text } from './text';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'destructive';

const toneClasses: Record<BadgeTone, { container: string; label: string }> = {
  neutral: { container: 'bg-muted border-border', label: 'text-muted-foreground' },
  brand: { container: 'bg-brand/10 border-brand/25', label: 'text-brand' },
  success: { container: 'bg-success/10 border-success/25', label: 'text-success' },
  warning: { container: 'bg-warning/10 border-warning/25', label: 'text-warning' },
  destructive: { container: 'bg-destructive/10 border-destructive/25', label: 'text-destructive' },
};

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  icon?: LucideIcon;
  dot?: boolean;
  className?: string;
};

export function Badge({ label, tone = 'neutral', icon: Icon, dot, className }: BadgeProps) {
  const { colors } = useThemedColors();
  const color = {
    neutral: colors.mutedForeground,
    brand: colors.brand,
    success: colors.success,
    warning: colors.warning,
    destructive: colors.destructive,
  }[tone];

  return (
    <View
      className={cn(
        'flex-row items-center self-start rounded-full border px-2.5 py-[3px]',
        toneClasses[tone].container,
        className
      )}
      style={{ gap: 5 }}
    >
      {dot ? <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} /> : null}
      {Icon ? <Icon size={12} color={color} strokeWidth={2.4} /> : null}
      <Text variant="caption" maxFontSizeMultiplier={1.3} className={cn('font-semibold', toneClasses[tone].label)}>
        {label}
      </Text>
    </View>
  );
}
