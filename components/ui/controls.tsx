import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { cn, initials } from '@/lib/utils';
import { Text } from './text';

type Option<T extends string> = { value: T; label: string; count?: number };

type SegmentedProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Two to four mutually exclusive views of the same content. */
export function SegmentedControl<T extends string>({ options, value, onChange, className }: SegmentedProps<T>) {
  return (
    <View className={cn('flex-row rounded-xl bg-muted p-1', className)} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) Haptics.selectionAsync().catch(() => {});
              onChange(option.value);
            }}
            className={cn(
              'min-h-[36px] flex-1 items-center justify-center rounded-lg px-2',
              selected && 'bg-card border border-border'
            )}
          >
            <Text
              variant="footnote"
              maxFontSizeMultiplier={1.3}
              numberOfLines={1}
              className={cn('font-semibold', selected ? 'text-foreground' : 'text-muted-foreground')}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Horizontally scrolling filter chips, for more options than a segmented control holds. */
export function FilterChips<T extends string>({ options, value, onChange, className }: SegmentedProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={cn('-mx-5', className)}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) Haptics.selectionAsync().catch(() => {});
              onChange(option.value);
            }}
            className={cn(
              'h-9 flex-row items-center rounded-full border px-4',
              selected ? 'border-primary bg-primary' : 'border-border bg-card'
            )}
            style={{ gap: 6 }}
          >
            <Text
              variant="footnote"
              maxFontSizeMultiplier={1.3}
              className={cn('font-semibold', selected ? 'text-primary-foreground' : 'text-foreground')}
            >
              {option.label}
            </Text>
            {typeof option.count === 'number' ? (
              <Text
                variant="caption"
                maxFontSizeMultiplier={1.3}
                className={cn('font-semibold', selected ? 'text-primary-foreground/70' : 'text-muted-foreground')}
              >
                {option.count}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Avatar({ name, uri, size = 44 }: { name?: string | null; uri?: string | null; size?: number }) {
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-primary"
      style={{ width: size, height: size }}
      accessibilityElementsHidden
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} />
      ) : (
        <Text
          maxFontSizeMultiplier={1}
          className="font-display-semibold text-primary-foreground"
          style={{ fontSize: size * 0.38 }}
        >
          {initials(name)}
        </Text>
      )}
    </View>
  );
}
