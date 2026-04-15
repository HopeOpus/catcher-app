import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  ScrollView,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemedColors } from '@/hooks/useThemedColors';
import { useSession } from '@/contexts/session-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useGetItemsAnalytics, useGetNotifications } from '@/services/api-hooks';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  withSequence,
  Easing,
  interpolate,
  SlideInRight,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// ANIMATED GREETING ICON
// ============================================================================
const AnimatedGreetingIcon: React.FC<{ colors: any }> = ({ colors }) => {
  const waveRotation = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    waveRotation.value = withRepeat(
      withSequence(
        withTiming(15, { duration: 150, easing: Easing.ease }),
        withTiming(-15, { duration: 150, easing: Easing.ease }),
        withTiming(15, { duration: 150, easing: Easing.ease }),
        withTiming(0, { duration: 150, easing: Easing.ease }),
        withTiming(0, { duration: 1500 })
      ),
      -1,
      false
    );
    scale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 300 }),
        withTiming(1, { duration: 300 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      false
    );
  }, [scale, waveRotation]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${waveRotation.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View style={iconStyle}>
      <Text style={{ fontSize: 28 }}>👋</Text>
    </Animated.View>
  );
};

// ============================================================================
// ANIMATED STAT NUMBER
// ============================================================================
const AnimatedStatNumber: React.FC<{ value: number; delay?: number }> = ({ value, delay = 0 }) => {
  const animatedValue = useSharedValue(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      animatedValue.value = withTiming(value, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      });
    }, delay);
    return () => clearTimeout(timeout);
  }, [animatedValue, value, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(animatedValue.value, [0, value * 0.1, value], [0.3, 0.7, 1]),
  }));

  return (
    <Animated.Text
      style={animatedStyle}
      className="text-3xl font-bold text-foreground"
    >
      {value}
    </Animated.Text>
  );
};

// ============================================================================
// PREMIUM STAT CARD
// ============================================================================
const PremiumStatCard: React.FC<{
  label: string;
  value?: number;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  iconColor: string;
  index: number;
  isLoading?: boolean;
}> = ({ label, value, icon, gradient, iconColor, index, isLoading }) => {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.delay(100 + index * 80).springify()}
      style={cardStyle}
      className="flex-1 min-w-[46%]"
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className="overflow-hidden rounded-2xl"
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 16, borderRadius: 16 }}
        >
          <View className="flex-row items-center justify-between mb-3">
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            >
              <Ionicons name={icon} size={20} color={iconColor} />
            </View>
            <Ionicons name="trending-up" size={16} color="rgba(255,255,255,0.5)" />
          </View>

          {isLoading ? (
            <View className="h-9 w-16 rounded-lg bg-white/20" />
          ) : (
            <AnimatedStatNumber value={value ?? 0} delay={index * 100} />
          )}

          <Text
            className="text-xs mt-1 font-medium"
            style={{ color: 'rgba(255,255,255,0.8)' }}
          >
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

// ============================================================================
// STATUS DISTRIBUTION CHART
// ============================================================================
const StatusDistributionChart: React.FC<{
  safePct: number;
  stolenPct: number;
  unknownPct: number;
  isLoading: boolean;
  lastUpdated?: string;
  theme: string;
}> = ({ safePct, stolenPct, unknownPct, isLoading, lastUpdated, theme }) => {
  const safeWidth = useSharedValue(0);
  const stolenWidth = useSharedValue(0);
  const unknownWidth = useSharedValue(0);

  useEffect(() => {
    if (!isLoading) {
      safeWidth.value = withTiming(safePct, { duration: 800, easing: Easing.out(Easing.cubic) });
      stolenWidth.value = withTiming(stolenPct, { duration: 800, easing: Easing.out(Easing.cubic) });
      unknownWidth.value = withTiming(unknownPct, { duration: 800, easing: Easing.out(Easing.cubic) });
    }
  }, [isLoading, safePct, safeWidth, stolenPct, stolenWidth, unknownPct, unknownWidth]);

  const safeBarStyle = useAnimatedStyle(() => ({
    width: `${safeWidth.value}%`,
  }));
  const stolenBarStyle = useAnimatedStyle(() => ({
    width: `${stolenWidth.value}%`,
  }));
  const unknownBarStyle = useAnimatedStyle(() => ({
    width: `${unknownWidth.value}%`,
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(350).springify()}
      className="rounded-2xl overflow-hidden border border-border/30"
    >
      <BlurView
        intensity={theme === 'dark' ? 30 : 50}
        tint={theme === 'dark' ? 'dark' : 'light'}
        style={{ padding: 20 }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center mr-3">
              <Ionicons name="pie-chart" size={16} color="#6366f1" />
            </View>
            <Text className="text-base font-semibold text-foreground">Status Overview</Text>
          </View>
          {lastUpdated && (
            <View className="px-2 py-1 rounded-full bg-muted/50">
              <Text className="text-[10px] text-muted-foreground">
                {new Date(lastUpdated).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>

        {/* Animated progress bar */}
        <View className="h-4 w-full rounded-full overflow-hidden bg-muted/40 flex-row mb-4">
          {isLoading ? (
            <View className="flex-1 bg-muted/60" />
          ) : (
            <>
              <Animated.View
                style={[safeBarStyle, { backgroundColor: '#10b981' }]}
                className="h-full rounded-l-full"
              />
              <Animated.View
                style={[stolenBarStyle, { backgroundColor: '#ef4444' }]}
                className="h-full"
              />
              <Animated.View
                style={[unknownBarStyle, { backgroundColor: '#f59e0b' }]}
                className="h-full rounded-r-full"
              />
            </>
          )}
        </View>

        {/* Legend */}
        <View className="flex-row items-center justify-between">
          <StatusLegendItem color="#10b981" label="Safe" value={safePct} isLoading={isLoading} />
          <StatusLegendItem color="#ef4444" label="Stolen" value={stolenPct} isLoading={isLoading} />
          <StatusLegendItem color="#f59e0b" label="Unknown" value={unknownPct} isLoading={isLoading} />
        </View>
      </BlurView>
    </Animated.View>
  );
};

const StatusLegendItem: React.FC<{
  color: string;
  label: string;
  value: number;
  isLoading: boolean;
}> = ({ color, label, value, isLoading }) => (
  <View className="flex-row items-center">
    <View
      className="w-3 h-3 rounded-full mr-2"
      style={{ backgroundColor: color }}
    />
    <View>
      <Text className="text-xs text-muted-foreground">{label}</Text>
      {isLoading ? (
        <View className="h-4 w-8 rounded bg-muted/40 mt-0.5" />
      ) : (
        <Text className="text-sm font-semibold text-foreground">{value}%</Text>
      )}
    </View>
  </View>
);

// ============================================================================
// CATEGORY INSIGHTS CARD
// ============================================================================
const CategoryInsightsCard: React.FC<{
  categories: { category: string; count: number }[];
  total: number;
  isLoading: boolean;
  theme: string;
  colors: any;
}> = ({ categories, total, isLoading, theme, colors }) => {
  const categoryColors = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];

  return (
    <Animated.View
      entering={FadeInDown.delay(450).springify()}
      className="rounded-2xl overflow-hidden border border-border/30"
    >
      <BlurView
        intensity={theme === 'dark' ? 30 : 50}
        tint={theme === 'dark' ? 'dark' : 'light'}
        style={{ padding: 20 }}
      >
        <View className="flex-row items-center mb-4">
          <View className="w-8 h-8 rounded-lg bg-violet-500/10 items-center justify-center mr-3">
            <Ionicons name="grid" size={16} color="#8b5cf6" />
          </View>
          <Text className="text-base font-semibold text-foreground">Top Categories</Text>
        </View>

        {isLoading ? (
          <View className="gap-y-3">
            {[1, 2, 3].map((i) => (
              <View key={i} className="gap-y-2">
                <View className="flex-row justify-between">
                  <View className="h-3 w-24 rounded bg-muted/50" />
                  <View className="h-3 w-8 rounded bg-muted/50" />
                </View>
                <View className="h-2 rounded-full bg-muted/40" />
              </View>
            ))}
          </View>
        ) : categories.length > 0 ? (
          <View className="gap-y-3">
            {categories.map((cat, index) => {
              const pct = total > 0 ? Math.round((cat.count / total) * 100) : 0;
              return (
                <Animated.View
                  key={cat.category}
                  entering={SlideInRight.delay(500 + index * 100).springify()}
                  className="gap-y-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View
                        className="w-2 h-2 rounded-full mr-2"
                        style={{ backgroundColor: categoryColors[index % categoryColors.length] }}
                      />
                      <Text className="text-sm text-foreground capitalize">{cat.category}</Text>
                    </View>
                    <Text className="text-xs text-muted-foreground font-medium">
                      {cat.count} items
                    </Text>
                  </View>
                  <View className="h-2 rounded-full bg-muted/30 overflow-hidden">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: categoryColors[index % categoryColors.length],
                      }}
                    />
                  </View>
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <View className="py-6 items-center">
            <View className="w-12 h-12 rounded-full bg-muted/30 items-center justify-center mb-3">
              <Ionicons name="folder-open-outline" size={24} color={colors.mutedForeground} />
            </View>
            <Text className="text-sm text-muted-foreground text-center">
              No categories yet
            </Text>
            <Text className="text-xs text-muted-foreground/70 text-center mt-1">
              Register your first item to see insights
            </Text>
          </View>
        )}
      </BlurView>
    </Animated.View>
  );
};

// ============================================================================
// RECENT ITEMS SECTION
// ============================================================================
const RecentItemsSection: React.FC<{
  items: {
    id: string;
    name: string;
    status: 'safe' | 'stolen' | 'unknown';
    category: string | null;
    created_at: string;
    image_url: string | null;
    serial_number: string;
  }[];
  isLoading: boolean;
  theme: string;
  colors: any;
}> = ({ items, isLoading, theme, colors }) => {
  const statusConfig = {
    safe: {
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      text: 'text-emerald-600',
      icon: 'shield-checkmark' as const,
      iconColor: '#10b981',
    },
    stolen: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      text: 'text-red-600',
      icon: 'alert-circle' as const,
      iconColor: '#ef4444',
    },
    unknown: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-600',
      icon: 'help-circle' as const,
      iconColor: '#f59e0b',
    },
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(550).springify()}
      className="rounded-2xl overflow-hidden border border-border/30"
    >
      <BlurView
        intensity={theme === 'dark' ? 30 : 50}
        tint={theme === 'dark' ? 'dark' : 'light'}
        style={{ padding: 20 }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <View className="w-8 h-8 rounded-lg bg-blue-500/10 items-center justify-center mr-3">
              <Ionicons name="time" size={16} color="#3b82f6" />
            </View>
            <Text className="text-base font-semibold text-foreground">Recent Items</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/items' as any)}
            className="flex-row items-center"
          >
            <Text className="text-xs text-primary font-medium mr-1">See All</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View className="gap-y-3">
            {[1, 2, 3].map((i) => (
              <View key={i} className="flex-row items-center gap-3">
                <View className="w-12 h-12 rounded-xl bg-muted/50" />
                <View className="flex-1 gap-y-2">
                  <View className="h-4 w-3/4 rounded bg-muted/50" />
                  <View className="h-3 w-1/2 rounded bg-muted/40" />
                </View>
                <View className="w-16 h-6 rounded-full bg-muted/50" />
              </View>
            ))}
          </View>
        ) : items.length > 0 ? (
          <View className="gap-y-3">
            {items.map((item, index) => {
              const status = statusConfig[item.status];
              return (
                <AnimatedPressable
                  key={item.id}
                  entering={FadeInDown.delay(600 + index * 80)}
                  onPress={() => router.push(`/items/${item.id}` as any)}
                  className="flex-row items-center gap-3 p-2 -mx-2 rounded-xl active:bg-muted/30"
                >
                  <View className="w-12 h-12 rounded-xl bg-muted/30 overflow-hidden items-center justify-center border border-border/30">
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons name="cube" size={20} color={colors.mutedForeground} />
                    )}
                  </View>

                  <View className="flex-1">
                    <Text
                      className="text-sm font-medium text-foreground"
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text
                      className="text-xs text-muted-foreground mt-0.5"
                      numberOfLines={1}
                    >
                      {item.serial_number}
                      {item.category ? ` • ${item.category}` : ''}
                    </Text>
                  </View>

                  <View
                    className={`flex-row items-center px-2.5 py-1 rounded-full ${status.bg} border ${status.border}`}
                  >
                    <Ionicons name={status.icon} size={10} color={status.iconColor} />
                    <Text className={`text-[10px] font-medium ml-1 capitalize ${status.text}`}>
                      {item.status}
                    </Text>
                  </View>
                </AnimatedPressable>
              );
            })}
          </View>
        ) : (
          <View className="py-6 items-center">
            <View className="w-12 h-12 rounded-full bg-muted/30 items-center justify-center mb-3">
              <Ionicons name="cube-outline" size={24} color={colors.mutedForeground} />
            </View>
            <Text className="text-sm text-muted-foreground text-center">
              No items registered yet
            </Text>
            <Text className="text-xs text-muted-foreground/70 text-center mt-1">
              Start by registering your first valuable
            </Text>
          </View>
        )}
      </BlurView>
    </Animated.View>
  );
};

// ============================================================================
// QUICK ACTION CARDS
// ============================================================================
const QuickActionCard: React.FC<{
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  onPress: () => void;
  index: number;
  isPrimary?: boolean;
}> = ({ title, subtitle, icon, gradient, onPress, index, isPrimary = false }) => {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.97);
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.delay(650 + index * 100).springify()}
      style={cardStyle}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className="overflow-hidden rounded-2xl"
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 18,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View className="flex-row items-center flex-1">
            <View
              className="w-11 h-11 rounded-xl items-center justify-center mr-4"
              style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
            >
              <Ionicons name={icon} size={22} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-semibold text-base">{title}</Text>
              <Text
                className="text-xs mt-0.5"
                style={{ color: 'rgba(255,255,255,0.8)' }}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            </View>
          </View>
          <View
            className="w-8 h-8 rounded-full items-center justify-center"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

// ============================================================================
// ERROR BANNER
// ============================================================================
const ErrorBanner: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <Animated.View
    entering={FadeIn.duration(300)}
    className="rounded-2xl overflow-hidden border border-red-500/30"
  >
    <LinearGradient
      colors={['rgba(239, 68, 68, 0.1)', 'rgba(239, 68, 68, 0.05)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ padding: 16, flexDirection: 'row', alignItems: 'center' }}
    >
      <View className="w-10 h-10 rounded-xl bg-red-500/20 items-center justify-center mr-3">
        <Ionicons name="cloud-offline" size={20} color="#ef4444" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-semibold text-red-600">Connection Error</Text>
        <Text className="text-xs text-red-500/80 mt-0.5">
          Unable to load dashboard data
        </Text>
      </View>
      <TouchableOpacity
        onPress={onRetry}
        className="px-4 py-2 rounded-xl bg-red-500/20"
      >
        <Text className="text-xs font-medium text-red-600">Retry</Text>
      </TouchableOpacity>
    </LinearGradient>
  </Animated.View>
);

// ============================================================================
// MAIN HOME SCREEN
// ============================================================================
const HomeScreen = () => {
  const { theme, colors } = useThemedColors();
  const { user } = useSession();
  const { data, isLoading, isError, refetch, isRefetching } = useGetItemsAnalytics();
  const notificationsQuery = useGetNotifications({ limit: 1, status: 'all' });
  const analytics = data?.data;
  const unreadNotificationCount = notificationsQuery.data?.unreadCount ?? 0;

  const total = analytics?.totals.total ?? 0;
  const safe = analytics?.totals.safe ?? 0;
  const stolen = analytics?.totals.stolen ?? 0;
  const unknown = analytics?.totals.unknown ?? 0;
  const safePct = analytics?.ratios.safe ?? 0;
  const stolenPct = analytics?.ratios.stolen ?? 0;
  const unknownPct = analytics?.ratios.unknown ?? 0;

  // Get greeting based on time
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const displayName = user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    'there';

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`} edges={['top', 'bottom']}>
      {/* Custom Header */}
      <Animated.View
        entering={FadeIn.duration(300)}
        className="px-5 pt-2 pb-4"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <AnimatedGreetingIcon colors={colors} />
            <View className="ml-3">
              <Text className="text-sm text-muted-foreground">{greeting}</Text>
              <Text className="text-xl font-bold text-foreground">
                {displayName.split(' ')[0]}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-x-2">
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/search')}
              className="w-10 h-10 rounded-xl bg-muted/40 items-center justify-center"
            >
              <Ionicons name="search" size={18} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/notifications' as any)}
              className="w-10 h-10 rounded-xl bg-muted/40 items-center justify-center"
            >
              <Ionicons name="notifications-outline" size={18} color={colors.foreground} />
              {unreadNotificationCount > 0 ? (
                <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-rose-500" />
              ) : null}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/settings')}
              className="w-10 h-10 rounded-xl bg-muted/40 items-center justify-center"
            >
              <Ionicons name="settings-outline" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={!!isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
      >
        {/* Error Banner */}
        {isError && (
          <View className="mb-5">
            <ErrorBanner onRetry={refetch} />
          </View>
        )}

        {/* Stats Grid */}
        <View className="flex-row flex-wrap gap-3 mb-5">
          <PremiumStatCard
            label="Total Items"
            value={isLoading ? undefined : total}
            icon="layers"
            gradient={theme === 'dark'
              ? ['#4f46e5', '#6366f1']
              : ['#6366f1', '#818cf8']}
            iconColor="#ffffff"
            index={0}
            isLoading={isLoading}
          />
          <PremiumStatCard
            label="Safe"
            value={isLoading ? undefined : safe}
            icon="shield-checkmark"
            gradient={['#059669', '#10b981']}
            iconColor="#ffffff"
            index={1}
            isLoading={isLoading}
          />
          <PremiumStatCard
            label="Stolen"
            value={isLoading ? undefined : stolen}
            icon="alert-circle"
            gradient={['#dc2626', '#ef4444']}
            iconColor="#ffffff"
            index={2}
            isLoading={isLoading}
          />
          <PremiumStatCard
            label="Unknown"
            value={isLoading ? undefined : unknown}
            icon="help-circle"
            gradient={['#d97706', '#f59e0b']}
            iconColor="#ffffff"
            index={3}
            isLoading={isLoading}
          />
        </View>

        {/* Status Distribution */}
        <View className="mb-5">
          <StatusDistributionChart
            safePct={safePct}
            stolenPct={stolenPct}
            unknownPct={unknownPct}
            isLoading={isLoading}
            lastUpdated={analytics?.last_updated_at!}
            theme={theme}
          />
        </View>

        {/* Category Insights */}
        <View className="mb-5">
          <CategoryInsightsCard
            categories={analytics?.top_categories || []}
            total={total}
            isLoading={isLoading}
            theme={theme}
            colors={colors}
          />
        </View>

        {/* Recent Items */}
        <View className="mb-5">
          <RecentItemsSection
            items={analytics?.recent_items || []}
            isLoading={isLoading}
            theme={theme}
            colors={colors}
          />
        </View>

        {/* Quick Actions */}
        <View className="gap-y-3">
          <Animated.Text
            entering={FadeInDown.delay(600)}
            className="text-sm font-semibold text-foreground mb-1"
          >
            Quick Actions
          </Animated.Text>

          <QuickActionCard
            title="Register Item"
            subtitle="Secure your belongings in the registry"
            icon="add-circle"
            gradient={['#6366f1', '#8b5cf6']}
            onPress={() => router.push('/(tabs)/create')}
            index={0}
            isPrimary
          />

          <QuickActionCard
            title="Search Registry"
            subtitle="Verify serials before you buy"
            icon="search"
            gradient={theme === 'dark'
              ? ['#374151', '#4b5563']
              : ['#6b7280', '#9ca3af']}
            onPress={() => router.push('/(tabs)/search')}
            index={1}
          />
        </View>

        {/* App Branding Footer */}
        <Animated.View
          entering={FadeIn.delay(800)}
          className="mt-8 items-center pb-4"
        >
          <View className="flex-row items-center">
            <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
            <Text className="text-xs text-muted-foreground ml-2">
              Protected by Catcher
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
