import { getPropertyCoverUrl, PROPERTY_STATUS_UI } from '@/lib/property-dto';
import type { PropertyRecord } from '@/types/mobile-api';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View, Text, Pressable, Image } from 'react-native';

const ItemCard: React.FC<{ item: PropertyRecord; onPress?: () => void }> = ({ item, onPress }) => {
  const tone = PROPERTY_STATUS_UI[item.status];
  const imageUrl = getPropertyCoverUrl(item);

  return (
    <Pressable
      onPress={onPress}
      className="rounded-xl border border-border/60 bg-card p-3 flex-row gap-3 active:opacity-90"
    >
      <View className="w-12 h-12 rounded-lg bg-muted/50 overflow-hidden items-center justify-center">
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <Ionicons name="cube" size={18} color="#9ca3af" />
        )}
      </View>
      <View className="flex-1 gap-y-1">
        <Text className="text-[13px] text-foreground font-semibold" numberOfLines={1}>
          {item.name}
        </Text>
        <Text className="text-[11px] text-muted-foreground" numberOfLines={1}>
          SN {item.serial_number}
          {item.type ? ` • ${item.type}` : ''}
        </Text>
      </View>
      <View className={`self-start px-2 py-1 rounded-full ${tone.bgClassName}`}>
        <Text className={`text-[10px] font-medium ${tone.textClassName}`}>{tone.label}</Text>
      </View>
    </Pressable>
  );
};

export default ItemCard;
