import React from 'react';
import { Pressable, View, type PressableProps, type ViewProps } from 'react-native';
import { cn } from '@/lib/utils';
import { Text } from './text';

type CardProps = ViewProps & { className?: string; padded?: boolean };

export function Card({ className, padded = true, ...props }: CardProps) {
  return (
    <View
      className={cn('rounded-2xl border border-border bg-card', padded && 'p-4', className)}
      {...props}
    />
  );
}

type PressableCardProps = PressableProps & { className?: string; padded?: boolean; children?: React.ReactNode };

export function PressableCard({ className, padded = true, children, ...props }: PressableCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className={cn(
        'rounded-2xl border border-border bg-card active:bg-muted',
        padded && 'p-4',
        className
      )}
      {...props}
    >
      {children}
    </Pressable>
  );
}

type CardHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function CardHeader({ title, description, action, className }: CardHeaderProps) {
  return (
    <View className={cn('mb-3 flex-row items-start justify-between', className)} style={{ gap: 12 }}>
      <View className="flex-1">
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {description ? (
          <Text variant="footnote" tone="muted" className="mt-0.5">
            {description}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}
