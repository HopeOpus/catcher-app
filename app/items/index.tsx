import StackHeader from "@/components/header.stack";
import { useThemedColors } from "@/hooks/useThemedColors";
import { getPropertyCoverUrl, PROPERTY_STATUS_UI, type PropertyListStatus } from "@/lib/property-dto";
import { useGetProperties } from "@/services/api-hooks";
import type { PropertyRecord } from "@/types/mobile-api";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const AnimatedSearchBar: React.FC<{
  value: string;
  onChangeText: (text: string) => void;
  onClear: () => void;
  theme: string;
  colors: any;
}> = ({ value, onChangeText, onClear, theme, colors }) => {
  const [isFocused, setIsFocused] = useState(false);
  const scale = useSharedValue(1);

  const handleFocus = () => {
    setIsFocused(true);
    scale.value = withSpring(1.01);
  };

  const handleBlur = () => {
    setIsFocused(false);
    scale.value = withSpring(1);
  };

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.delay(100).springify()} style={containerStyle} className="mb-4">
      <View
        className={`rounded-2xl overflow-hidden border ${
          isFocused ? "border-primary/50" : "border-border/30"
        }`}
      >
        <BlurView
          intensity={theme === "dark" ? 20 : 40}
          tint={theme === "dark" ? "dark" : "light"}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 4,
          }}
        >
          <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center mr-3">
            <Ionicons name="search" size={16} color={colors.primary} />
          </View>
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder="Search by name or serial..."
            placeholderTextColor={colors.mutedForeground}
            className="flex-1 text-foreground text-[15px] h-12"
            autoCapitalize="none"
          />
          {!!value && (
            <TouchableOpacity onPress={onClear} className="px-3 py-1.5 rounded-lg bg-muted/50">
              <Text className="text-[11px] font-medium text-muted-foreground">Clear</Text>
            </TouchableOpacity>
          )}
        </BlurView>
      </View>
    </Animated.View>
  );
};

const StatusFilterChips: React.FC<{
  selected: PropertyListStatus;
  onSelect: (status: PropertyListStatus) => void;
  theme: string;
  colors: any;
}> = ({ selected, onSelect, theme, colors }) => {
  const chips: {
    key: PropertyListStatus;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { key: "all", label: "All", icon: "apps" },
    { key: "Active", label: "Safe", icon: "shield-checkmark" },
    { key: "Stolen", label: "Stolen", icon: "alert-circle" },
    { key: "Flagged", label: "Flagged", icon: "help-circle" },
  ];

  return (
    <Animated.View entering={FadeInDown.delay(150).springify()} className="flex-row gap-2 mb-5">
      {chips.map((chip, index) => {
        const isSelected = selected === chip.key;
        const statusTone = chip.key === "all" ? null : PROPERTY_STATUS_UI[chip.key];

        return (
          <AnimatedPressable
            key={chip.key}
            entering={FadeInUp.delay(200 + index * 50).springify()}
            onPress={() => onSelect(chip.key)}
            className="flex-1"
          >
            {isSelected ? (
              <LinearGradient
                colors={chip.key === "all" ? ["#6366f1", "#8b5cf6"] : statusTone!.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: 14,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                }}
              >
                <Ionicons name={chip.icon} size={14} color="#ffffff" />
                <Text className="text-[11px] font-semibold text-white ml-1.5">{chip.label}</Text>
              </LinearGradient>
            ) : (
              <View
                className="py-2.5 px-3 rounded-[14px] border border-border/40 items-center flex-row justify-center"
                style={{
                  backgroundColor: theme === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                }}
              >
                <Ionicons name={chip.icon} size={14} color={colors.mutedForeground} />
                <Text className="text-[11px] font-medium text-muted-foreground ml-1.5">{chip.label}</Text>
              </View>
            )}
          </AnimatedPressable>
        );
      })}
    </Animated.View>
  );
};

const PremiumItemCard: React.FC<{
  item: PropertyRecord;
  index: number;
  onPress: () => void;
  theme: string;
  colors: any;
}> = ({ item, index, onPress, theme, colors }) => {
  const scale = useSharedValue(1);
  const status = PROPERTY_STATUS_UI[item.status];
  const imageUrl = getPropertyCoverUrl(item);

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      entering={SlideInRight.delay(index * 60).springify()}
      style={cardStyle}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      className="mb-3"
    >
      <View className="rounded-2xl overflow-hidden border border-border/30">
        <BlurView
          intensity={theme === "dark" ? 20 : 40}
          tint={theme === "dark" ? "dark" : "light"}
          style={{ padding: 14, flexDirection: "row", alignItems: "center" }}
        >
          <View className="w-16 h-16 rounded-xl overflow-hidden border border-border/30 bg-muted/30 items-center justify-center mr-4">
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
            ) : (
              <View className="w-full h-full items-center justify-center">
                <Ionicons name="cube" size={24} color={colors.mutedForeground} />
              </View>
            )}
          </View>

          <View className="flex-1">
            <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
              {item.name}
            </Text>
            <View className="flex-row items-center mt-1">
              <Ionicons name="barcode-outline" size={12} color={colors.mutedForeground} />
              <Text className="text-xs text-muted-foreground ml-1.5" numberOfLines={1}>
                {item.serial_number}
              </Text>
            </View>
            {item.type && (
              <View className="flex-row items-center mt-1">
                <Ionicons name="grid-outline" size={12} color={colors.mutedForeground} />
                <Text className="text-xs text-muted-foreground ml-1.5">{item.type}</Text>
              </View>
            )}
          </View>

          <View className="items-end">
            <View
              className={`flex-row items-center px-3 py-1.5 rounded-full ${status.bgClassName} border ${status.borderClassName}`}
            >
              <Ionicons name={status.icon} size={12} color={status.color} />
              <Text className={`text-[10px] font-semibold ml-1.5 ${status.textClassName}`}>{status.label}</Text>
            </View>
            <View className="flex-row items-center mt-2">
              <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
            </View>
          </View>
        </BlurView>
      </View>
    </AnimatedPressable>
  );
};

const SkeletonItemCard: React.FC<{ index: number; theme: string }> = ({ index, theme }) => (
  <Animated.View
    entering={FadeIn.delay(index * 50)}
    className="rounded-2xl overflow-hidden border border-border/30 mb-3"
  >
    <BlurView
      intensity={theme === "dark" ? 20 : 40}
      tint={theme === "dark" ? "dark" : "light"}
      style={{ padding: 14, flexDirection: "row", alignItems: "center" }}
    >
      <View className="w-16 h-16 rounded-xl bg-muted/40" />
      <View className="flex-1 ml-4 gap-y-2">
        <View className="h-4 rounded-lg bg-muted/50 w-3/4" />
        <View className="h-3 rounded-lg bg-muted/40 w-1/2" />
        <View className="h-3 rounded-lg bg-muted/30 w-2/5" />
      </View>
      <View className="w-16 h-7 rounded-full bg-muted/40" />
    </BlurView>
  </Animated.View>
);

const EmptyState: React.FC<{
  hasFilters: boolean;
  colors: any;
  onRegister: () => void;
}> = ({ hasFilters, colors, onRegister }) => (
  <Animated.View entering={FadeInUp.springify()} className="items-center justify-center py-16 px-6">
    <View className="w-20 h-20 rounded-full bg-primary/10 items-center justify-center mb-5">
      <Ionicons name={hasFilters ? "search" : "cube-outline"} size={36} color={colors.primary} />
    </View>
    <Text className="text-lg font-semibold text-foreground text-center mb-2">
      {hasFilters ? "No properties found" : "No properties yet"}
    </Text>
    <Text className="text-sm text-muted-foreground text-center mb-6 px-4">
      {hasFilters
        ? "Try adjusting your search or filters to find what you're looking for."
        : "Start protecting your valuables by registering your first property."}
    </Text>
    {!hasFilters && (
      <TouchableOpacity onPress={onRegister} className="overflow-hidden rounded-xl">
        <LinearGradient
          colors={["#6366f1", "#8b5cf6"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 14,
            paddingHorizontal: 28,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name="add-circle" size={18} color="#ffffff" />
          <Text className="text-white font-semibold ml-2">Register Property</Text>
        </LinearGradient>
      </TouchableOpacity>
    )}
  </Animated.View>
);

const EndOfList: React.FC<{ itemCount: number }> = ({ itemCount }) => (
  <View className="py-6 items-center">
    <View className="flex-row items-center px-4 py-2 rounded-full bg-muted/30">
      <Ionicons name="checkmark-circle" size={14} color="#10b981" />
      <Text className="text-[11px] text-muted-foreground ml-2">
        You&apos;ve seen all {itemCount} item{itemCount !== 1 ? "s" : ""}
      </Text>
    </View>
  </View>
);

const ItemsListScreen = () => {
  const { theme, colors } = useThemedColors();
  const [status, setStatus] = useState<PropertyListStatus>("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isLoading, refetch, isRefetching } = useGetProperties({
    status,
    query: debouncedQuery || undefined,
  });

  const items = data?.data ?? [];

  const hasFilters = status !== "all" || !!debouncedQuery;

  const renderItem = useCallback(
    ({ item, index }: { item: PropertyRecord; index: number }) => (
      <PremiumItemCard
        item={item}
        index={index}
        onPress={() => router.push({ pathname: "/items/[id]", params: { id: item.id } })}
        theme={theme}
        colors={colors}
      />
    ),
    [theme, colors],
  );

  const keyExtractor = useCallback((item: PropertyRecord) => item.id, []);

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`} edges={["bottom"]}>
      <StackHeader title="Your Items" />

      <View className="px-5 pt-2">
        <Animated.View entering={FadeIn.duration(300)} className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-xs text-muted-foreground">Manage and update your registry</Text>
            {items.length > 0 && (
              <Text className="text-[10px] text-muted-foreground/70 mt-0.5">
                {(data?.count ?? items.length)} item{(data?.count ?? items.length) !== 1 ? "s" : ""} registered
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/create")}
            className="flex-row items-center px-3 py-2 rounded-xl bg-primary/10"
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text className="text-xs font-medium text-primary ml-1">Add</Text>
          </TouchableOpacity>
        </Animated.View>

        <AnimatedSearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery("")}
          theme={theme}
          colors={colors}
        />

        <StatusFilterChips selected={status} onSelect={setStatus} theme={theme} colors={colors} />
      </View>

      <FlatList
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={!!isRefetching} onRefresh={refetch} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
        ListFooterComponent={items.length > 0 ? <EndOfList itemCount={items.length} /> : null}
        ListEmptyComponent={
          isLoading || isRefetching ? (
            <View>
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonItemCard key={i} index={i} theme={theme} />
              ))}
            </View>
          ) : (
            <EmptyState
              hasFilters={hasFilters}
              colors={colors}
              onRegister={() => router.push("/(tabs)/create")}
            />
          )
        }
      />
    </SafeAreaView>
  );
};

export default ItemsListScreen;
