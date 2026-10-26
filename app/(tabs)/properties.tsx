import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Package, Plus, Search } from 'lucide-react-native';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import {
  Badge,
  EmptyState,
  ErrorState,
  FilterChips,
  IconButton,
  Input,
  PageHeader,
  Screen,
  Skeleton,
  Text,
} from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { useInfiniteProperties } from '@/services/api-hooks';
import { getPropertyCoverUrl, type PropertyListStatus } from '@/lib/property-dto';
import { propertyStatusUi } from '@/lib/status-ui';
import { formatDate } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { PropertyRecord } from '@/types/mobile-api';

const PAGE_SIZE = 20;

function PropertyRow({ property }: { property: PropertyRecord }) {
  const { colors } = useThemedColors();
  const status = propertyStatusUi(property.status);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${property.name}, ${property.type}, ${status.label}`}
      onPress={() => router.push(`/items/${property.id}`)}
      className="flex-row items-center rounded-2xl border border-border bg-card p-3 active:bg-muted"
      style={{ gap: 12 }}
    >
      <PropertyThumb uri={getPropertyCoverUrl(property)} type={property.type} size={60} radius={14} />
      <View className="flex-1">
        <Text variant="subhead" numberOfLines={1}>
          {property.name}
        </Text>
        <Text variant="footnote" tone="muted" numberOfLines={1} className="mt-0.5">
          {property.type} · {property.serial_number}
        </Text>
        <View className="mt-2 flex-row items-center" style={{ gap: 8 }}>
          <Badge label={status.label} tone={status.tone} dot />
          <Text variant="caption" tone="muted">
            {formatDate(property.date_registered)}
          </Text>
        </View>
      </View>
      <ChevronRight size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function PropertiesScreen() {
  const { colors } = useThemedColors();
  const { isBusiness } = useActiveAccount();
  const [status, setStatus] = useState<PropertyListStatus>('all');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const list = useInfiniteProperties(PAGE_SIZE, { status, query: debounced || undefined });
  const items = useMemo(() => list.data?.pages.flatMap((page) => page.data ?? []) ?? [], [list.data]);
  const total = list.data?.pages[0]?.count ?? items.length;
  const error = list.data?.pages[0]?.error;
  const filtered = status !== 'all' || !!debounced;

  const onEndReached = useCallback(() => {
    if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
  }, [list]);

  const header = (
    <View>
      <PageHeader
        title={isBusiness ? 'Business assets' : 'Properties'}
        subtitle={
          list.isLoading
            ? ' '
            : `${total} ${total === 1 ? 'property' : 'properties'} registered${isBusiness ? ' to this business' : ''}`
        }
        actions={<IconButton icon={Plus} label="Register a property" variant="primary" onPress={() => router.push('/register')} />}
      />
      <Input
        icon={Search}
        value={query}
        onChangeText={setQuery}
        placeholder="Name, serial number or type"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        containerClassName="mb-3"
      />
      <FilterChips<PropertyListStatus>
        className="mb-5"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'all', label: 'All' },
          { value: 'Active', label: 'Active' },
          { value: 'Flagged', label: 'Flagged' },
          { value: 'Stolen', label: 'Stolen' },
        ]}
      />
      {error ? <ErrorState title="Couldn't load properties" onRetry={() => list.refetch()} className="mb-4" /> : null}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <PropertyRow property={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          list.isLoading ? (
            <View style={{ gap: 10 }}>
              {[0, 1, 2, 3].map((index) => (
                <View key={index} className="flex-row items-center rounded-2xl border border-border bg-card p-3" style={{ gap: 12 }}>
                  <Skeleton width={60} height={60} radius={14} />
                  <View className="flex-1" style={{ gap: 8 }}>
                    <Skeleton width="65%" height={15} />
                    <Skeleton width="45%" height={12} />
                  </View>
                </View>
              ))}
            </View>
          ) : filtered ? (
            <EmptyState icon={Search} title="No matches" message="Try a different search or clear the status filter." />
          ) : (
            <EmptyState
              icon={Package}
              title="No properties yet"
              message="Register your first property with photos and its serial number to start building its ownership record."
              actionLabel="Register a property"
              actionIcon={Plus}
              onAction={() => router.push('/register')}
            />
          )
        }
        ListFooterComponent={
          list.isFetchingNextPage ? (
            <View className="py-6">
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : null
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => list.refetch()} tintColor={colors.brand} />
        }
      />
    </Screen>
  );
}
