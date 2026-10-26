import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeIn, useReducedMotion } from 'react-native-reanimated';
import { Camera, SearchCheck, Siren } from 'lucide-react-native';
import { CatcherLogo, CatcherMark } from '@/components/brand/CatcherMark';
import { Button, IconTile, Text } from '@/components/ui';
import { useThemedColors } from '@/hooks/useThemedColors';

const VALUES = [
  {
    icon: Camera,
    title: 'Register with photos and serials',
    body: 'A clean ownership record for every valuable you own.',
  },
  {
    icon: SearchCheck,
    title: 'Verify before you buy',
    body: 'Check ownership and theft status in the public registry.',
  },
  {
    icon: Siren,
    title: 'Respond fast if it goes missing',
    body: 'Report it stolen and the registry warns buyers right away.',
  },
] as const;

const PANEL_NAVY = '#0F2651';
const PANEL_STEEL = '#36689E';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemedColors();
  const reduceMotion = useReducedMotion();
  const enter = (delay: number) => (reduceMotion ? FadeIn.duration(1) : FadeInDown.delay(delay).duration(520));

  return (
    <View className="flex-1 bg-background">
      <View style={[styles.panel, { paddingTop: insets.top + 16 }]}>
        <View style={styles.markBleed} pointerEvents="none">
          <CatcherMark size={420} color={PANEL_STEEL} />
        </View>

        <View className="px-6">
          <CatcherLogo size={30} color="#FFFFFF" />
        </View>

        <Animated.View entering={enter(80)} className="mt-auto px-6 pb-8">
          <Text variant="display" className="text-white" style={{ fontSize: 40, lineHeight: 44 }} accessibilityRole="header">
            Protect what you own.
          </Text>
          <Text variant="callout" className="mt-3 text-white/80" style={{ maxWidth: 340 }}>
            Register valuables with photos and serial numbers, keep a clean ownership record, and
            respond quickly if something goes missing.
          </Text>
        </Animated.View>
      </View>

      <View className="justify-between px-6 pt-6" style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
        <View style={{ gap: 18 }}>
          {VALUES.map((value, index) => (
            <Animated.View key={value.title} entering={enter(180 + index * 70)} className="flex-row items-start" style={{ gap: 14 }}>
              <IconTile icon={value.icon} size={40} />
              <View className="flex-1">
                <Text variant="subhead">{value.title}</Text>
                <Text variant="footnote" tone="muted" className="mt-0.5">
                  {value.body}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={enter(420)} style={{ gap: 10 }} className="mt-6">
          <Button label="Create account" size="lg" fullWidth onPress={() => router.push('/auth/register')} />
          <Button label="Sign in" size="lg" variant="secondary" fullWidth onPress={() => router.push('/auth/login')} />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/info')}
            hitSlop={8}
            className="mt-1 min-h-[44px] items-center justify-center"
          >
            <Text variant="footnote" tone="muted">
              New to Catcher? <Text variant="footnote" className="font-semibold" style={{ color: colors.brand }}>See how it works</Text>
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: PANEL_NAVY,
    flex: 1,
    minHeight: 280,
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  markBleed: {
    position: 'absolute',
    right: -150,
    top: -24,
    opacity: 0.28,
  },
});
