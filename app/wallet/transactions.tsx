import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { History } from 'lucide-react-native';
import { TransactionRow } from '@/components/wallet/TransactionRow';
import { EmptyState, ErrorState, SegmentedControl, Skeleton } from '@/components/ui';
import { useGetWalletTransactions } from '@/services/api-hooks';
import { useThemedColors } from '@/hooks/useThemedColors';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'credit' | 'debit';

export default function WalletActivityScreen() {
  const { colors } = useThemedColors();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useGetWalletTransactions({ limit: 100 });
  const all = useMemo(() => query.data?.data ?? [], [query.data]);
  const items = filter === 'all' ? all : all.filter((item) => item.direction === filter);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => (
        <View
          className={cn(
            'mx-5 overflow-hidden border-x border-border bg-card',
            index === 0 && 'rounded-t-2xl border-t',
            index === items.length - 1 && 'rounded-b-2xl border-b'
          )}
        >
          <TransactionRow transaction={item} />
        </View>
      )}
      ItemSeparatorComponent={() => (
        <View className="mx-5 border-x border-border bg-card">
          <View className="ml-[64px] h-px bg-border" />
        </View>
      )}
      ListHeaderComponent={
        <View className="px-5 pb-4 pt-2">
          <SegmentedControl<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'credit', label: 'Money in' },
              { value: 'debit', label: 'Money out' },
            ]}
          />
          {query.data?.error ? <ErrorState className="mt-4" title="Couldn't load activity" onRetry={() => query.refetch()} /> : null}
        </View>
      }
      ListEmptyComponent={
        <View className="px-5">
          {query.isLoading ? (
            <Skeleton height={240} radius={16} />
          ) : (
            <EmptyState icon={History} title="No activity here" message="Credits you earn, receive, send or spend appear in this list." />
          )}
        </View>
      }
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} tintColor={colors.brand} />}
    />
  );
}
