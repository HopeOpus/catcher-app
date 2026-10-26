import React, { forwardRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import { Text } from './text';

export type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string | null;
  icon?: LucideIcon;
  trailing?: React.ReactNode;
  containerClassName?: string;
  multiline?: boolean;
};

export const Input = forwardRef<TextInput, InputProps>(function Input(
  { label, hint, error, icon: Icon, trailing, containerClassName, secureTextEntry, multiline, editable = true, onFocus, onBlur, ...props },
  ref
) {
  const { colors } = useThemedColors();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isSecure = !!secureTextEntry && !revealed;

  return (
    <View className={cn('mb-4', containerClassName)}>
      {label ? (
        <Text variant="footnote" className="mb-1.5 font-semibold">
          {label}
        </Text>
      ) : null}
      <View
        className={cn(
          'flex-row items-center rounded-xl border bg-card px-3.5',
          multiline ? 'min-h-[104px] items-start py-3' : 'h-12',
          error ? 'border-destructive' : focused ? 'border-ring' : 'border-input',
          !editable && 'bg-muted'
        )}
        style={{ gap: 10, borderWidth: focused || error ? 1.5 : 1 }}
      >
        {Icon ? <Icon size={18} color={error ? colors.destructive : colors.mutedForeground} strokeWidth={2} /> : null}
        <TextInput
          ref={ref}
          editable={editable}
          multiline={multiline}
          secureTextEntry={isSecure}
          placeholderTextColor={colors.mutedForeground}
          selectionColor={colors.brand}
          cursorColor={colors.brand}
          accessibilityLabel={label ?? props.placeholder}
          accessibilityHint={error ?? hint}
          maxFontSizeMultiplier={1.5}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className={cn('flex-1 text-[16px] text-foreground', multiline ? 'min-h-[80px]' : 'h-full')}
          style={multiline ? { textAlignVertical: 'top' } : undefined}
          {...props}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={12}
            onPress={() => setRevealed((value) => !value)}
          >
            {revealed ? (
              <EyeOff size={18} color={colors.mutedForeground} />
            ) : (
              <Eye size={18} color={colors.mutedForeground} />
            )}
          </Pressable>
        ) : null}
        {trailing}
      </View>
      {error ? (
        <Text variant="footnote" tone="destructive" className="mt-1.5" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="footnote" tone="muted" className="mt-1.5">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});
