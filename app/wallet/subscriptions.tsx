import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';

import StackHeader from '@/components/header.stack';
import { formatNgnFromKobo } from '@/lib/checkout-artifacts';
import { formatWalletDate } from '@/lib/wallet-ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import { useGetPropertyCoverages } from '@/services/api-hooks';

export default function WalletSubscriptionsScreen() {
  const { theme, colors } = useThemedColors();
  const [refreshing, setRefreshing] = useState(false);
  const coveragesQuery = useGetPropertyCoverages({ limit: 100 });
  const coverages = coveragesQuery.data?.data ?? [];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await coveragesQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const isInitialLoading = coveragesQuery.isLoading && coverages.length === 0;

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Subscriptions" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading your coverage history...
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        >
          {coverages.length === 0 ? (
            <View className="mt-6 items-center rounded-3xl border border-border/30 bg-card px-6 py-10">
              <Ionicons name="albums-outline" size={32} color={colors.mutedForeground} />
              <Text className="mt-4 text-lg font-semibold text-foreground">
                No subscription history yet
              </Text>
              <Text className="mt-2 text-center text-sm leading-6 text-muted-foreground">
                Property coverage plans will appear here as soon as checkout is completed.
              </Text>
            </View>
          ) : (
            <View className="mt-4 gap-4">
              {coverages.map((coverage) => (
                <Pressable
                  key={coverage.id}
                  onPress={() =>
                    router.push({
                      pathname: '/items/coverage/[coverageId]' as any,
                      params: { coverageId: coverage.id },
                    })
                  }
                  className="overflow-hidden rounded-3xl border border-border/30"
                >
                  <BlurView
                    intensity={theme === 'dark' ? 24 : 42}
                    tint={theme === 'dark' ? 'dark' : 'light'}
                    style={{ padding: 18 }}
                  >
                    <View className="flex-row items-start">
                      {coverage.propertyPhotoUrl ? (
                        <Image
                          source={{ uri: coverage.propertyPhotoUrl }}
                          style={{ width: 68, height: 68, borderRadius: 18 }}
                          contentFit="cover"
                        />
                      ) : (
                        <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-muted/30">
                          <Ionicons name="shield-checkmark-outline" size={24} color={colors.mutedForeground} />
                        </View>
                      )}

                      <View className="ml-4 flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="flex-1 pr-3 text-base font-semibold text-foreground">
                            {coverage.propertyName}
                          </Text>
                          <Text className="text-sm font-semibold text-primary">
                            {formatNgnFromKobo(coverage.priceNgnKobo)}
                          </Text>
                        </View>

                        <Text className="mt-1 text-xs text-muted-foreground">
                          {coverage.planName} • {coverage.propertySerialNumber}
                        </Text>
                        <Text className="mt-1 text-xs text-muted-foreground">
                          Started {formatWalletDate(coverage.startsAt)}
                        </Text>
                        <Text className="mt-1 text-xs text-muted-foreground">
                          Expires {formatWalletDate(coverage.expiresAt)}
                        </Text>

                        <View className="mt-3 self-start rounded-full bg-primary/10 px-3 py-1">
                          <Text className="text-[11px] font-semibold text-primary">
                            {coverage.status}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </BlurView>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
