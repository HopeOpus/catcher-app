import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useThemedColors } from '@/hooks/useThemedColors';
import { MARK_ARMS, MARK_VIEWBOX } from './mark-paths';

type MarkProps = {
  size?: number;
  color?: string;
  style?: ViewStyle;
};

/** The Catcher shield mark. `size` is the rendered height in points. */
export function CatcherMark({ size = 32, color, style }: MarkProps) {
  const { colors } = useThemedColors();
  const width = (size * MARK_VIEWBOX.width) / MARK_VIEWBOX.height;

  return (
    <Svg
      width={width}
      height={size}
      viewBox={`0 0 ${MARK_VIEWBOX.width} ${MARK_VIEWBOX.height}`}
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {MARK_ARMS.map((arm) => (
        <Path key={arm.length} d={arm.d} fill={color ?? colors.mark} fillRule="evenodd" />
      ))}
    </Svg>
  );
}

type LogoProps = {
  size?: number;
  color?: string;
};

/** Mark plus the "Catcher" wordmark, set in Archivo like the web header. */
export function CatcherLogo({ size = 28, color }: LogoProps) {
  const { colors } = useThemedColors();

  return (
    <View
      className="flex-row items-center"
      style={{ gap: size * 0.3 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Catcher"
    >
      <CatcherMark size={size} color={color} />
      <Text
        style={{
          fontFamily: 'Archivo_700Bold',
          fontSize: size * 0.86,
          letterSpacing: -size * 0.03,
          color: color ?? colors.foreground,
          includeFontPadding: false,
        }}
      >
        Catcher
      </Text>
    </View>
  );
}
