import React, { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { cn } from '@/lib/utils';
import { Text } from '@/components/ui';

type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
};

/**
 * One hidden TextInput rendered as boxes, so paste and iOS one-time-code
 * autofill both work and VoiceOver reads it as a single field.
 */
export function CodeInput({ value, onChange, length = 6, error, onComplete, autoFocus = true }: CodeInputProps) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      accessible={false}
      className="mb-2"
    >
      <View className="flex-row justify-between" style={{ gap: 8 }}>
        {Array.from({ length }).map((_, index) => {
          const char = value[index] ?? '';
          const active = focused && index === Math.min(value.length, length - 1);
          return (
            <View
              key={index}
              className={cn(
                'h-14 flex-1 items-center justify-center rounded-xl border bg-card',
                error ? 'border-destructive' : active ? 'border-ring' : char ? 'border-brand/40' : 'border-input'
              )}
              style={{ borderWidth: active || error ? 1.5 : 1 }}
            >
              <Text variant="title" style={{ fontVariant: ['tabular-nums'] }} maxFontSizeMultiplier={1.2}>
                {char}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, length);
          onChange(digits);
          if (digits.length === length) onComplete?.(digits);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        accessibilityLabel={`${length}-digit code`}
        caretHidden
        style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%' }}
      />
    </Pressable>
  );
}
