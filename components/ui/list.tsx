import React from 'react';
import { Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Text } from './text';

type ListGroupProps = {
  title?: string;
  footer?: string;
  children: React.ReactNode;
  className?: string;
};

/** Inset grouped list, the iOS Settings shape. */
export function ListGroup({ title, footer, children, className }: ListGroupProps) {
  const rows = React.Children.toArray(children).filter(Boolean);

  return (
    <View className={cn('mb-6', className)}>
      {title ? (
        <Text variant="footnote" tone="muted" className="mb-2 ml-4 font-semibold" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((row, index) => (
          <View key={index}>
            {row}
            {index < rows.length - 1 ? <View className="ml-[60px] h-px bg-border" /> : null}
          </View>
        ))}
      </View>
      {footer ? (
        <Text variant="footnote" tone="muted" className="mx-4 mt-2">
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export type IconTone = 'brand' | 'success' | 'warning' | 'destructive' | 'neutral';

const iconTileClasses: Record<IconTone, string> = {
  brand: 'bg-brand/15',
  success: 'bg-success/15',
  warning: 'bg-warning/15',
  destructive: 'bg-destructive/15',
  neutral: 'bg-muted',
};

export function IconTile({ icon: Icon, tone = 'brand', size = 36 }: { icon: LucideIcon; tone?: IconTone; size?: number }) {
  const { colors } = useThemedColors();
  const color = {
    brand: colors.brand,
    success: colors.success,
    warning: colors.warning,
    destructive: colors.destructive,
    neutral: colors.mutedForeground,
  }[tone];

  return (
    <View
      className={cn('items-center justify-center rounded-[10px]', iconTileClasses[tone])}
      style={{ width: size, height: size }}
    >
      <Icon size={size * 0.5} color={color} strokeWidth={2.1} />
    </View>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: LucideIcon;
  iconTone?: IconTone;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  showChevron?: boolean;
  accessibilityHint?: string;
};

export function ListRow({
  title,
  subtitle,
  value,
  icon,
  iconTone = 'brand',
  leading,
  trailing,
  onPress,
  destructive,
  showChevron = !!onPress,
  accessibilityHint,
}: ListRowProps) {
  const { colors } = useThemedColors();

  const content = (
    <View className="min-h-[56px] flex-row items-center px-4 py-3" style={{ gap: 12 }}>
      {leading ?? (icon ? <IconTile icon={icon} tone={destructive ? 'destructive' : iconTone} size={32} /> : null)}
      <View className="flex-1">
        <Text variant="callout" className={cn('font-medium', destructive && 'text-destructive')} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="muted" className="mt-0.5" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="callout" tone="muted" numberOfLines={1} className="max-w-[45%] text-right">
          {value}
        </Text>
      ) : null}
      {trailing}
      {showChevron ? <ChevronRight size={18} color={colors.mutedForeground} strokeWidth={2} /> : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      className="active:bg-muted"
    >
      {content}
    </Pressable>
  );
}

/** Label/value pair for detail screens. */
export function DetailRow({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <View className="flex-row items-start justify-between px-4 py-3" style={{ gap: 16 }}>
      <Text variant="callout" tone="muted">
        {label}
      </Text>
      <Text
        variant="callout"
        selectable
        className={cn('flex-1 text-right font-medium', mono && 'tracking-wide')}
        style={mono ? { fontVariant: ['tabular-nums'] } : undefined}
      >
        {value || '—'}
      </Text>
    </View>
  );
}
