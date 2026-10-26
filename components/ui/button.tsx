import React from 'react';
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Text } from './text';

const containerVariants = {
  primary: 'bg-primary',
  brand: 'bg-brand',
  secondary: 'bg-card border border-brand/50',
  soft: 'bg-accent',
  ghost: 'bg-transparent',
  destructive: 'bg-destructive',
  'destructive-soft': 'bg-destructive/10',
  'destructive-ghost': 'bg-transparent',
} as const;

const labelVariants = {
  primary: 'text-primary-foreground',
  brand: 'text-brand-foreground',
  secondary: 'text-primary',
  soft: 'text-accent-foreground',
  ghost: 'text-brand',
  destructive: 'text-destructive-foreground',
  'destructive-soft': 'text-destructive',
  'destructive-ghost': 'text-destructive',
} as const;

const sizes = {
  lg: { container: 'h-[52px] px-5 rounded-2xl', label: 'text-[16px]', icon: 20 },
  md: { container: 'h-12 px-4 rounded-xl', label: 'text-[15px]', icon: 18 },
  sm: { container: 'h-9 px-3 rounded-lg', label: 'text-[14px]', icon: 16 },
} as const;

export type ButtonVariant = keyof typeof containerVariants;

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: ButtonVariant;
  size?: keyof typeof sizes;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  haptic?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  disabled,
  className,
  haptic = true,
  onPress,
  ...props
}: ButtonProps) {
  const { colors } = useThemedColors();
  const pressed = useSharedValue(0);
  const isDisabled = disabled || loading;
  const sizing = sizes[size];

  const iconColor = {
    primary: colors.primaryForeground,
    brand: colors.brandForeground,
    secondary: colors.primary,
    soft: colors.accentForeground,
    ghost: colors.brand,
    destructive: colors.destructiveForeground,
    'destructive-soft': colors.destructive,
    'destructive-ghost': colors.destructive,
  }[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.025 }],
    opacity: 1 - pressed.value * 0.12,
  }));

  // NativeWind styles the plain Pressable; the Animated wrapper only carries the press scale.
  return (
    <Animated.View style={[animatedStyle, fullWidth ? { alignSelf: 'stretch' } : null]}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={size === 'sm' ? 6 : undefined}
      onPressIn={() => {
        pressed.value = withTiming(1, { duration: 90 });
      }}
      onPressOut={() => {
        pressed.value = withTiming(0, { duration: 160 });
      }}
      onPress={(event) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(event);
      }}
      className={cn(
        'flex-row items-center justify-center',
        sizing.container,
        containerVariants[variant],
        fullWidth && 'w-full',
        isDisabled && 'opacity-50',
        className
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        <View className="flex-row items-center" style={{ gap: 8 }}>
          {Icon ? <Icon size={sizing.icon} color={iconColor} strokeWidth={2.2} /> : null}
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            className={cn('font-semibold', sizing.label, labelVariants[variant])}
          >
            {label}
          </Text>
          {IconRight ? <IconRight size={sizing.icon} color={iconColor} strokeWidth={2.2} /> : null}
        </View>
      )}
    </Pressable>
    </Animated.View>
  );
}

type IconButtonProps = Omit<PressableProps, 'children'> & {
  icon: LucideIcon;
  label: string;
  variant?: 'plain' | 'muted' | 'primary';
  badge?: boolean;
  className?: string;
};

/** 44pt icon-only control with a required accessible label. */
export function IconButton({ icon: Icon, label, variant = 'muted', badge, className, onPress, ...props }: IconButtonProps) {
  const { colors } = useThemedColors();
  const color = variant === 'primary' ? colors.primaryForeground : colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={(event) => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.(event);
      }}
      className={cn(
        'h-11 w-11 items-center justify-center rounded-full active:opacity-70',
        variant === 'muted' && 'bg-card border border-border',
        variant === 'primary' && 'bg-primary',
        className
      )}
      {...props}
    >
      <Icon size={20} color={color} strokeWidth={2} />
      {badge ? (
        <View className="absolute right-[9px] top-[9px] h-2.5 w-2.5 rounded-full border-2 border-card bg-destructive" />
      ) : null}
    </Pressable>
  );
}
