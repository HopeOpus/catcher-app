import React, { useEffect } from 'react';
import { Pressable, View, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AlertTriangle, ArrowRight, CircleCheck, Info, type LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Button } from './button';
import { Text } from './text';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: LucideIcon;
  className?: string;
};

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction, actionIcon, className }: EmptyStateProps) {
  const { colors } = useThemedColors();

  return (
    <View
      className={cn('items-center rounded-2xl border border-dashed border-input px-6 py-10', className)}
    >
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-accent">
        <Icon size={26} color={colors.brand} strokeWidth={1.9} />
      </View>
      <Text variant="heading" className="text-center">
        {title}
      </Text>
      {message ? (
        <Text variant="callout" tone="muted" className="mt-1.5 max-w-[300px] text-center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} icon={actionIcon} onPress={onAction} className="mt-5" />
      ) : null}
    </View>
  );
}

export type BannerTone = 'info' | 'success' | 'warning' | 'destructive';

const bannerClasses: Record<BannerTone, string> = {
  info: 'bg-brand/10 border-brand/25',
  success: 'bg-success/10 border-success/25',
  warning: 'bg-warning/10 border-warning/30',
  destructive: 'bg-destructive/10 border-destructive/25',
};

const bannerText: Record<BannerTone, 'brand' | 'success' | 'warning' | 'destructive'> = {
  info: 'brand',
  success: 'success',
  warning: 'warning',
  destructive: 'destructive',
};

type BannerProps = {
  tone?: BannerTone;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  className?: string;
};

/** Inline alert in the web dashboard's "Alerts & Next Steps" style. */
export function Banner({ tone = 'info', title, message, actionLabel, onAction, icon, className }: BannerProps) {
  const { colors } = useThemedColors();
  const color = { info: colors.brand, success: colors.success, warning: colors.warning, destructive: colors.destructive }[tone];
  const Icon = icon ?? (tone === 'success' ? CircleCheck : tone === 'info' ? Info : AlertTriangle);

  const body = (
    <View className={cn('flex-row rounded-2xl border p-4', bannerClasses[tone], className)} style={{ gap: 12 }}>
      <Icon size={20} color={color} strokeWidth={2.1} style={{ marginTop: 1 }} />
      <View className="flex-1">
        <Text variant="subhead" tone={bannerText[tone]}>
          {title}
        </Text>
        {message ? (
          <Text variant="footnote" className="mt-1 text-foreground/80">
            {message}
          </Text>
        ) : null}
        {actionLabel ? (
          <View className="mt-2.5 flex-row items-center" style={{ gap: 6 }}>
            <Text variant="footnote" tone={bannerText[tone]} className="font-semibold">
              {actionLabel}
            </Text>
            <ArrowRight size={14} color={color} strokeWidth={2.4} />
          </View>
        ) : null}
      </View>
    </View>
  );

  if (!onAction) return body;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${actionLabel ?? ''}`} onPress={onAction} className="active:opacity-80">
      {body}
    </Pressable>
  );
}

export function Skeleton({ width = '100%', height = 16, radius = 8, className }: { width?: DimensionValue; height?: number; radius?: number; className?: string }) {
  const { colors } = useThemedColors();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [pulse, reduceMotion]);

  const style = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.35 }));

  return (
    <View className={className}>
      <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.muted }, style]} />
    </View>
  );
}

type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
};

export function ErrorState({
  title = "Couldn't load this",
  message = 'Check your connection and try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <Banner
      tone="destructive"
      title={title}
      message={message}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
      className={className}
    />
  );
}
