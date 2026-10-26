import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useThemedColors } from '@/hooks/useThemedColors';
import { MARK_ARMS, MARK_VIEWBOX } from './mark-paths';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const MARK_HEIGHT = 112;
const MARK_WIDTH = (MARK_HEIGHT * MARK_VIEWBOX.width) / MARK_VIEWBOX.height;
// Stroke width in viewBox units (the mark is ~2300 units tall).
const STROKE = 26;

const DRAW_MS = 900;
const ARM_STAGGER_MS = 110;
const FILL_DELAY_MS = 620;
const FILL_MS = 420;
const WORDMARK_DELAY_MS = 900;
const MIN_VISIBLE_MS = 1700;
const EXIT_MS = 340;

const drawEase = Easing.bezier(0.65, 0, 0.35, 1);
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);

type Arm = (typeof MARK_ARMS)[number];

function DrawnArm({
  arm,
  index,
  color,
  fill,
  reduceMotion,
}: {
  arm: Arm;
  index: number;
  color: string;
  fill: SharedValue<number>;
  reduceMotion: boolean;
}) {
  const draw = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) return;
    draw.value = withDelay(
      index * ARM_STAGGER_MS,
      withTiming(1, { duration: DRAW_MS, easing: drawEase, reduceMotion: ReduceMotion.Never })
    );
  }, [draw, index, reduceMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: arm.length * (1 - draw.value),
    strokeOpacity: 1 - fill.value,
    fillOpacity: fill.value,
  }));

  return (
    <AnimatedPath
      d={arm.d}
      fill={color}
      fillRule="evenodd"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinejoin="round"
      strokeDasharray={[arm.length, arm.length]}
      animatedProps={animatedProps}
    />
  );
}

type Props = {
  /** True once fonts and auth state are loaded. The splash holds until then. */
  ready: boolean;
  onFinish: () => void;
};

/**
 * Launch splash: the three arms of the Catcher mark trace themselves, the
 * shield fills in, then the wordmark rises beneath it. Picks up from the native
 * splash, which shows only the background color.
 */
export function AnimatedSplash({ ready, onFinish }: Props) {
  const { colors } = useThemedColors();
  const reduceMotion = useReducedMotion();
  const mountedAt = useRef(Date.now());

  const fill = useSharedValue(reduceMotion ? 1 : 0);
  const wordmark = useSharedValue(reduceMotion ? 1 : 0);
  const exit = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    fill.value = withDelay(FILL_DELAY_MS, withTiming(1, { duration: FILL_MS, easing: outExpo, reduceMotion: ReduceMotion.Never }));
    wordmark.value = withDelay(WORDMARK_DELAY_MS, withTiming(1, { duration: 520, easing: outExpo, reduceMotion: ReduceMotion.Never }));
  }, [fill, wordmark, reduceMotion]);

  useEffect(() => {
    if (!ready) return;
    const minVisible = reduceMotion ? 400 : MIN_VISIBLE_MS;
    const wait = Math.max(0, minVisible - (Date.now() - mountedAt.current));
    const timer = setTimeout(() => {
      exit.value = withTiming(1, { duration: EXIT_MS, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(onFinish)();
      });
    }, wait);
    return () => clearTimeout(timer);
  }, [ready, reduceMotion, exit, onFinish]);

  const containerStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
  const markStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.94 + fill.value * 0.06 + exit.value * 0.04 }],
  }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmark.value,
    transform: [{ translateY: (1 - wordmark.value) * 10 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.container, { backgroundColor: colors.background }, containerStyle]}
      accessible
      accessibilityLabel="Catcher is loading"
    >
      <Animated.View style={markStyle}>
        <Svg
          width={MARK_WIDTH}
          height={MARK_HEIGHT}
          viewBox={`${-STROKE} ${-STROKE} ${MARK_VIEWBOX.width + STROKE * 2} ${MARK_VIEWBOX.height + STROKE * 2}`}
        >
          {MARK_ARMS.map((arm, index) => (
            <DrawnArm
              key={arm.length}
              arm={arm}
              index={index}
              color={colors.mark}
              fill={fill}
              reduceMotion={reduceMotion}
            />
          ))}
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.wordmarkBlock, wordmarkStyle]}>
        <Text style={[styles.wordmark, { color: colors.foreground }]}>Catcher</Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground }]}>Protects what matters most</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  wordmarkBlock: {
    alignItems: 'center',
    marginTop: 28,
  },
  wordmark: {
    fontFamily: 'Archivo_700Bold',
    fontSize: 34,
    letterSpacing: -0.8,
  },
  tagline: {
    marginTop: 6,
    fontSize: 15,
    letterSpacing: 0.1,
  },
});

export default AnimatedSplash;
