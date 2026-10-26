import React, { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, ReceiptText } from 'lucide-react-native';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import { EmptyState, ErrorState, Skeleton, Text } from '@/components/ui';
import { useGetBillingReceipts } from '@/services/api-hooks';
import { cn, formatDate, formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

export default function BillingHistoryScreen() {
  const { colors } = useThemedColors();
  const query = useGetBillingReceipts({ limit: 100 });
  const receipts = useMemo(() => query.data?.data ?? [], [query.data]);
  const total = receipts.reduce((sum, receipt) => sum + receipt.amountKobo, 0);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={receipts}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.propertyName}, ${item.planName}, ${formatNairaFromKobo(item.amountKobo)}, ${formatDate(item.issuedAt)}`}
          onPress={() => router.push(`/items/receipts/${item.receiptNumber}`)}
          className={cn(
            'mx-5 flex-row items-center border-x border-border bg-card px-4 py-3 active:bg-muted',
            index === 0 && 'rounded-t-2xl border-t',
            index === receipts.length - 1 && 'rounded-b-2xl border-b'
          )}
          style={{ gap: 12 }}
        >
          <PropertyThumb uri={item.propertyPhotoUrl} type={item.propertyType} size={42} />
          <View className="flex-1">
            <Text variant="callout" className="font-medium" numberOfLines={1}>
              {item.propertyName}
            </Text>
            <Text variant="footnote" tone="muted" numberOfLines={1}>
              {item.planName} · {formatDate(item.issuedAt)}
            </Text>
          </View>
          <Text variant="callout" className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
            {formatNairaFromKobo(item.amountKobo)}
          </Text>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </Pressable>
      )}
      ItemSeparatorComponent={() => (
        <View className="mx-5 border-x border-border bg-card">
          <View className="ml-[70px] h-px bg-border" />
        </View>
      )}
      ListHeaderComponent={
        <View className="px-5 pb-4 pt-2">
          {receipts.length > 0 ? (
            <Text variant="callout" tone="muted">
              {receipts.length} {receipts.length === 1 ? 'payment' : 'payments'} · {formatNairaFromKobo(total)} total
            </Text>
          ) : null}
          {query.data?.error ? <ErrorState className="mt-2" title="Couldn't load billing history" onRetry={() => query.refetch()} /> : null}
        </View>
      }
      ListEmptyComponent={
        <View className="px-5">
          {query.isLoading ? (
            <Skeleton height={220} radius={16} />
          ) : (
            <EmptyState icon={ReceiptText} title="No payments yet" message="Receipts for property plans you pay for appear here." />
          )}
        </View>
      }
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} tintColor={colors.brand} />}
    />
  );
}
