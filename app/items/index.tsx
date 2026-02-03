import StackHeader from "@/components/header.stack";
import { useThemedColors } from "@/hooks/useThemedColors";
import { useInfiniteItems } from "@/services/api-hooks";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dimensions,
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
  withSpring
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PAGE_SIZE = 20;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// STATUS CONFIGURATION
// ============================================================================
const statusConfig = {
  safe: {
    label: "Safe",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    text: "text-emerald-600",
    icon: "shield-checkmark" as const,
    iconColor: "#10b981",
    gradient: ["#059669", "#10b981"] as [string, string],
  },
  stolen: {
    label: "Stolen",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    text: "text-red-600",
    icon: "alert-circle" as const,
    iconColor: "#ef4444",
    gradient: ["#dc2626", "#ef4444"] as [string, string],
  },
  unknown: {
    label: "Unknown",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    text: "text-amber-600",
    icon: "help-circle" as const,
    iconColor: "#f59e0b",
    gradient: ["#d97706", "#f59e0b"] as [string, string],
  },
};

// ============================================================================
// ANIMATED SEARCH BAR
// ============================================================================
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
    <Animated.View
      entering={FadeInDown.delay(100).springify()}
      style={containerStyle}
      className="mb-4"
    >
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
            <TouchableOpacity
              onPress={onClear}
              className="px-3 py-1.5 rounded-lg bg-muted/50"
            >
              <Text className="text-[11px] font-medium text-muted-foreground">
                Clear
              </Text>
            </TouchableOpacity>
          )}
        </BlurView>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// STATUS FILTER CHIPS
// ============================================================================
const StatusFilterChips: React.FC<{
  selected: "all" | "safe" | "stolen" | "unknown";
  onSelect: (status: "all" | "safe" | "stolen" | "unknown") => void;
  theme: string;
  colors: any;
}> = ({ selected, onSelect, theme, colors }) => {
  const chips: {
    key: "all" | "safe" | "stolen" | "unknown";
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
  }[] = [
    { key: "all", label: "All", icon: "apps", color: colors.primary },
    { key: "safe", label: "Safe", icon: "shield-checkmark", color: "#10b981" },
    { key: "stolen", label: "Stolen", icon: "alert-circle", color: "#ef4444" },
    { key: "unknown", label: "Unknown", icon: "help-circle", color: "#f59e0b" },
  ];

  return (
    <Animated.View
      entering={FadeInDown.delay(150).springify()}
      className="flex-row gap-2 mb-5"
    >
      {chips.map((chip, index) => {
        const isSelected = selected === chip.key;
        return (
          <AnimatedPressable
            key={chip.key}
            entering={FadeInUp.delay(200 + index * 50).springify()}
            onPress={() => onSelect(chip.key)}
            className="flex-1"
          >
            {isSelected ? (
              <LinearGradient
                colors={
                  chip.key === "all"
                    ? ["#6366f1", "#8b5cf6"]
                    : chip.key === "safe"
                      ? ["#059669", "#10b981"]
                      : chip.key === "stolen"
                        ? ["#dc2626", "#ef4444"]
                        : ["#d97706", "#f59e0b"]
                }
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
                <Text className="text-[11px] font-semibold text-white ml-1.5">
                  {chip.label}
                </Text>
              </LinearGradient>
            ) : (
              <View
                className="py-2.5 px-3 rounded-[14px] border border-border/40 items-center flex-row justify-center"
                style={{
                  backgroundColor:
                    theme === "dark"
                      ? "rgba(255,255,255,0.03)"
                      : "rgba(0,0,0,0.02)",
                }}
              >
                <Ionicons
                  name={chip.icon}
                  size={14}
                  color={colors.mutedForeground}
                />
                <Text className="text-[11px] font-medium text-muted-foreground ml-1.5">
                  {chip.label}
                </Text>
              </View>
            )}
          </AnimatedPressable>
        );
      })}
    </Animated.View>
  );
};

// ============================================================================
// PREMIUM ITEM CARD
// ============================================================================
const PremiumItemCard: React.FC<{
  item: any;
  index: number;
  onPress: () => void;
  theme: string;
  colors: any;
}> = ({ item, index, onPress, theme, colors }) => {
  const scale = useSharedValue(1);
  const status =
    statusConfig[item.status as keyof typeof statusConfig] ||
    statusConfig.unknown;

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const imageUrl = item.images?.[0] || item.image_url;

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
          {/* Image */}
          <View className="w-16 h-16 rounded-xl overflow-hidden border border-border/30 bg-muted/30 items-center justify-center mr-4">
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <View className="w-full h-full items-center justify-center">
                <Ionicons
                  name="cube"
                  size={24}
                  color={colors.mutedForeground}
                />
              </View>
            )}
          </View>

          {/* Content */}
          <View className="flex-1">
            <Text
              className="text-base font-semibold text-foreground"
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <View className="flex-row items-center mt-1">
              <Ionicons
                name="barcode-outline"
                size={12}
                color={colors.mutedForeground}
              />
              <Text
                className="text-xs text-muted-foreground ml-1.5"
                numberOfLines={1}
              >
                {item.serial_number}
              </Text>
            </View>
            {item.category && (
              <View className="flex-row items-center mt-1">
                <Ionicons
                  name="grid-outline"
                  size={12}
                  color={colors.mutedForeground}
                />
                <Text className="text-xs text-muted-foreground ml-1.5">
                  {item.category}
                </Text>
              </View>
            )}
          </View>

          {/* Status Badge */}
          <View className="items-end">
            <View
              className={`flex-row items-center px-3 py-1.5 rounded-full ${status.bg} border ${status.border}`}
            >
              <Ionicons name={status.icon} size={12} color={status.iconColor} />
              <Text
                className={`text-[10px] font-semibold ml-1.5 ${status.text}`}
              >
                {status.label}
              </Text>
            </View>
            <View className="flex-row items-center mt-2">
              <Ionicons
                name="chevron-forward"
                size={14}
                color={colors.mutedForeground}
              />
            </View>
          </View>
        </BlurView>
      </View>
    </AnimatedPressable>
  );
};

// ============================================================================
// SKELETON LOADING CARD
// ============================================================================
const SkeletonItemCard: React.FC<{ index: number; theme: string }> = ({
  index,
  theme,
}) => (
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

// ============================================================================
// EMPTY STATE
// ============================================================================
const EmptyState: React.FC<{
  hasFilters: boolean;
  colors: any;
  onRegister: () => void;
}> = ({ hasFilters, colors, onRegister }) => (
  <Animated.View
    entering={FadeInUp.springify()}
    className="items-center justify-center py-16 px-6"
  >
    <View className="w-20 h-20 rounded-full bg-primary/10 items-center justify-center mb-5">
      <Ionicons
        name={hasFilters ? "search" : "cube-outline"}
        size={36}
        color={colors.primary}
      />
    </View>
    <Text className="text-lg font-semibold text-foreground text-center mb-2">
      {hasFilters ? "No items found" : "No items yet"}
    </Text>
    <Text className="text-sm text-muted-foreground text-center mb-6 px-4">
      {hasFilters
        ? "Try adjusting your search or filters to find what you're looking for."
        : "Start protecting your valuables by registering your first item."}
    </Text>
    {!hasFilters && (
      <TouchableOpacity
        onPress={onRegister}
        className="overflow-hidden rounded-xl"
      >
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
          <Text className="text-white font-semibold ml-2">Register Item</Text>
        </LinearGradient>
      </TouchableOpacity>
    )}
  </Animated.View>
);

// ============================================================================
// FOOTER LOADING
// ============================================================================
const FooterLoading: React.FC<{ colors: any }> = ({ colors }) => (
  <View className="py-6 items-center">
    <View className="flex-row items-center gap-x-2">
      <View className="w-2 h-2 rounded-full bg-primary animate-pulse" />
      <View className="w-2 h-2 rounded-full bg-primary/60 animate-pulse" />
      <View className="w-2 h-2 rounded-full bg-primary/30 animate-pulse" />
    </View>
    <Text className="text-[11px] text-muted-foreground mt-2">
      Loading more...
    </Text>
  </View>
);

// ============================================================================
// END OF LIST
// ============================================================================
const EndOfList: React.FC<{ itemCount: number }> = ({ itemCount }) => (
  <View className="py-6 items-center">
    <View className="flex-row items-center px-4 py-2 rounded-full bg-muted/30">
      <Ionicons name="checkmark-circle" size={14} color="#10b981" />
      <Text className="text-[11px] text-muted-foreground ml-2">
        You`sve seen all {itemCount} item{itemCount !== 1 ? "s" : ""}
      </Text>
    </View>
  </View>
);

// ============================================================================
// MAIN SCREEN
// ============================================================================
const ItemsListScreen = () => {
  const { theme, colors } = useThemedColors();
  const [status, setStatus] = useState<"all" | "safe" | "stolen" | "unknown">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);

  const filters = useMemo(
    () => ({
      status: status === "all" ? undefined : status,
      query: debouncedQuery || undefined,
    }),
    [status, debouncedQuery],
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteItems(PAGE_SIZE, filters);

  const items = useMemo(
    () => (data?.pages ?? []).flatMap((p) => p.data ?? []),
    [data],
  );

  const hasFilters = status !== "all" || !!debouncedQuery;

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <PremiumItemCard
        item={item}
        index={index}
        onPress={() =>
          router.push({ pathname: "/items/[id]", params: { id: item.id } })
        }
        theme={theme}
        colors={colors}
      />
    ),
    [theme, colors],
  );

  const keyExtractor = useCallback((item: any) => item.id, []);

  return (
    <SafeAreaView
      className={`flex-1 ${theme} bg-background`}
      edges={["bottom"]}
    >
      <StackHeader title="Your Items" />

      <View className="px-5 pt-2">
        {/* Header Info */}
        <Animated.View
          entering={FadeIn.duration(300)}
          className="flex-row items-center justify-between mb-4"
        >
          <View>
            <Text className="text-xs text-muted-foreground">
              Manage and update your registry
            </Text>
            {items.length > 0 && (
              <Text className="text-[10px] text-muted-foreground/70 mt-0.5">
                {items.length} item{items.length !== 1 ? "s" : ""} registered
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

        {/* Search Bar */}
        <AnimatedSearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery("")}
          theme={theme}
          colors={colors}
        />

        {/* Status Filter Chips */}
        <StatusFilterChips
          selected={status}
          onSelect={setStatus}
          theme={theme}
          colors={colors}
        />
      </View>

      <FlatList
        data={items}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={!!isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        onEndReachedThreshold={0.4}
        onEndReached={onEndReached}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          isFetchingNextPage ? (
            <FooterLoading colors={colors} />
          ) : !hasNextPage && items.length > 0 ? (
            <EndOfList itemCount={items.length} />
          ) : null
        }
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
