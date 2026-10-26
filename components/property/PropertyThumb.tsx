import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Car, FileText, Gem, Package, Smartphone, type LucideIcon } from 'lucide-react-native';
import { useThemedColors } from '@/hooks/useThemedColors';

const TYPE_ICONS: Record<string, LucideIcon> = {
  Vehicle: Car,
  Electronics: Smartphone,
  Jewelry: Gem,
  Document: FileText,
};

export function propertyTypeIcon(type: string | null | undefined): LucideIcon {
  return (type && TYPE_ICONS[type]) || Package;
}

type Props = {
  uri?: string | null;
  type?: string | null;
  size?: number;
  radius?: number;
};

export function PropertyThumb({ uri, type, size = 48, radius = 12 }: Props) {
  const { colors } = useThemedColors();
  const Icon = propertyTypeIcon(type);

  return (
    <View
      className="items-center justify-center overflow-hidden bg-accent"
      style={{ width: size, height: size, borderRadius: radius }}
      accessibilityElementsHidden
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} />
      ) : (
        <Icon size={size * 0.44} color={colors.brand} strokeWidth={1.9} />
      )}
    </View>
  );
}
