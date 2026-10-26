import React from 'react';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { cn } from '@/lib/utils';

/**
 * Type scale. Display styles use Archivo (the web brand face); reading and UI
 * text stays on the platform font so it follows Dynamic Type comfortably.
 */
const variants = {
  display: 'font-display text-[34px] leading-[40px] tracking-tight',
  largeTitle: 'font-display text-[30px] leading-[36px] tracking-tight',
  title: 'font-display text-[24px] leading-[30px] tracking-tight',
  title2: 'font-display-semibold text-[20px] leading-[26px]',
  heading: 'font-display-semibold text-[17px] leading-[22px]',
  body: 'text-[16px] leading-[23px]',
  callout: 'text-[15px] leading-[21px]',
  subhead: 'text-[15px] leading-[20px] font-semibold',
  footnote: 'text-[13px] leading-[18px]',
  caption: 'text-[12px] leading-[16px]',
  overline: 'text-[12px] leading-[16px] font-semibold',
  metric: 'font-display text-[28px] leading-[32px] tracking-tight',
} as const;

const tones = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  brand: 'text-brand',
  inverse: 'text-primary-foreground',
  destructive: 'text-destructive',
  success: 'text-success',
  warning: 'text-warning',
} as const;

export type TextVariant = keyof typeof variants;
export type TextTone = keyof typeof tones;

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  className?: string;
};

export function Text({ variant = 'body', tone = 'default', className, maxFontSizeMultiplier = 1.6, ...props }: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      className={cn(variants[variant], tones[tone], className)}
      {...props}
    />
  );
}
