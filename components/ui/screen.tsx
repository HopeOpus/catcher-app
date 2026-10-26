import React from 'react';
import { RefreshControl, ScrollView, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Text } from './text';

type ScreenProps = {
  children: React.ReactNode;
  edges?: Edge[];
  className?: string;
};

/** Full-height themed container. Pushed screens get their header from the stack. */
export function Screen({ children, edges = ['top'], className }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className={cn('flex-1 bg-background', className)}>
      {children}
    </SafeAreaView>
  );
}

type ScrollScreenProps = ScrollViewProps & {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentClassName?: string;
  bottomInset?: number;
};

export function ScrollBody({ children, refreshing, onRefresh, contentClassName, bottomInset = 32, ...props }: ScrollScreenProps) {
  const { colors } = useThemedColors();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: bottomInset }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
        ) : undefined
      }
      {...props}
    >
      <View className={cn('px-5', contentClassName)}>{children}</View>
    </ScrollView>
  );
}

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  leading?: React.ReactNode;
  className?: string;
};

/** Large title for top-level tab screens. */
export function PageHeader({ title, subtitle, actions, leading, className }: PageHeaderProps) {
  return (
    <View className={cn('pb-5 pt-2', className)}>
      {leading || actions ? (
        <View className="mb-4 min-h-[44px] flex-row items-center justify-between">
          <View>{leading}</View>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            {actions}
          </View>
        </View>
      ) : null}
      <Text variant="largeTitle" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text variant="callout" tone="muted" className="mt-1.5">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

type SectionHeaderProps = {
  title: string;
  action?: React.ReactNode;
  className?: string;
};

export function SectionHeader({ title, action, className }: SectionHeaderProps) {
  return (
    <View className={cn('mb-3 mt-7 flex-row items-center justify-between', className)}>
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {action}
    </View>
  );
}
