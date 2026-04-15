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
import { useGetBillingReceipts } from '@/services/api-hooks';

export default function WalletReceiptsScreen() {
  const { theme, colors } = useThemedColors();
  const [refreshing, setRefreshing] = useState(false);
  const receiptsQuery = useGetBillingReceipts({ limit: 100 });
  const receipts = receiptsQuery.data?.data ?? [];
  const totalSpent = receipts.reduce((sum, receipt) => sum + receipt.amountKobo, 0);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await receiptsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const isInitialLoading = receiptsQuery.isLoading && receipts.length === 0;

  return (
    <SafeAreaView edges={['bottom']} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Billing History" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">
            Loading your billing history...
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
          <View className="mt-3 overflow-hidden rounded-3xl border border-border/30">
            <BlurView
              intensity={theme === 'dark' ? 28 : 45}
              tint={theme === 'dark' ? 'dark' : 'light'}
              style={{ padding: 20 }}
            >
              <Text className="text-[11px] uppercase tracking-[1.4px] text-muted-foreground">
                Receipt Overview
              </Text>
              <Text className="mt-2 text-3xl font-bold text-foreground">
                {receipts.length}
              </Text>
              <Text className="mt-1 text-sm text-muted-foreground">
                {receipts.length === 1 ? 'receipt issued' : 'receipts issued'}
              </Text>
              <Text className="mt-4 text-sm font-semibold text-foreground">
                Total tracked: {formatNgnFromKobo(totalSpent)}
              </Text>
            </BlurView>
          </View>

          {receipts.length === 0 ? (
            <View className="mt-6 items-center rounded-3xl border border-border/30 bg-card px-6 py-10">
              <Ionicons name="receipt-outline" size={32} color={colors.mutedForeground} />
              <Text className="mt-4 text-lg font-semibold text-foreground">
                No billing history yet
              </Text>
              <Text className="mt-2 text-center text-sm leading-6 text-muted-foreground">
                Completed paid registrations will show up here automatically.
              </Text>
            </View>
          ) : (
            <View className="mt-6 gap-4">
              {receipts.map((receipt) => (
                <Pressable
                  key={receipt.receiptNumber}
                  onPress={() =>
                    router.push({
                      pathname: '/items/receipts/[receiptNumber]' as any,
                      params: { receiptNumber: receipt.receiptNumber },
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
                      {receipt.propertyPhotoUrl ? (
                        <Image
                          source={{ uri: receipt.propertyPhotoUrl }}
                          style={{ width: 68, height: 68, borderRadius: 18 }}
                          contentFit="cover"
                        />
                      ) : (
                        <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-muted/30">
                          <Ionicons name="cube-outline" size={24} color={colors.mutedForeground} />
                        </View>
                      )}

                      <View className="ml-4 flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="flex-1 pr-3 text-base font-semibold text-foreground">
                            {receipt.propertyName}
                          </Text>
                          <Text className="text-sm font-semibold text-primary">
                            {formatNgnFromKobo(receipt.amountKobo)}
                          </Text>
                        </View>

                        <Text className="mt-1 text-xs text-muted-foreground">
                          {receipt.planName} • {receipt.propertySerialNumber}
                        </Text>
                        <Text className="mt-1 text-xs text-muted-foreground">
                          Receipt #{receipt.receiptNumber}
                        </Text>
                        <Text className="mt-3 text-xs font-medium text-foreground">
                          Issued {formatWalletDate(receipt.issuedAt)}
                        </Text>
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
