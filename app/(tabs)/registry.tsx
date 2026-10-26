import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronRight, Clock, ScanSearch, Search, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FilterChips,
  Input,
  PageHeader,
  Screen,
  Skeleton,
  Text,
} from '@/components/ui';
import { searchRegistry, type RegistrySearchPayload } from '@/services/api';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  rememberRegistryResults,
} from '@/lib/registry-cache';
import { REGISTRY_STATUS } from '@/lib/status-ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { ItemStatus, RegistrySearchItem } from '@/types/mobile-api';

const PAGE_SIZE = 20;
const MIN_QUERY = 2;

type StatusFilter = 'all' | ItemStatus;

function ResultRow({ item }: { item: RegistrySearchItem }) {
  const { colors } = useThemedColors();
  const verdict = REGISTRY_STATUS[item.status] ?? REGISTRY_STATUS.unknown;
  const owner = item.registrar_name || item.owner;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, serial ${item.serial_number}, ${verdict.label}`}
      onPress={() => router.push(`/registry/${item.id}`)}
      className="rounded-2xl border border-border bg-card p-3 active:bg-muted"
    >
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <PropertyThumb uri={item.image_url || item.images?.[0]} type={item.category} size={56} radius={14} />
        <View className="flex-1">
          <Text variant="subhead" numberOfLines={1}>
            {item.name}
          </Text>
          <Text variant="footnote" tone="muted" numberOfLines={1} className="mt-0.5">
            {item.category ?? 'Property'} · {item.serial_number}
          </Text>
          {owner ? (
            <Text variant="caption" tone="muted" numberOfLines={1} className="mt-1">
              Registered to {owner}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} color={colors.mutedForeground} />
      </View>
      <View className="mt-3 border-t border-border pt-3">
        <Badge label={verdict.label} tone={verdict.tone} icon={verdict.icon} />
      </View>
    </Pressable>
  );
}

export default function RegistryScreen() {
  const { colors } = useThemedColors();
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    getRecentSearches().then(setRecent);
  }, []);

  const search = useInfiniteQuery({
    queryKey: ['registrySearch', submitted, status],
    enabled: submitted.length >= MIN_QUERY,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const payload: RegistrySearchPayload = { query: submitted, limit: PAGE_SIZE, offset: pageParam };
      if (status !== 'all') payload.status = status;
      const response = await searchRegistry(payload);
      rememberRegistryResults(response.data ?? []);
      return response;
    },
    getNextPageParam: (last, pages) => {
      const fetched = pages.reduce((sum, page) => sum + (page.data?.length ?? 0), 0);
      return fetched < (last.count ?? 0) ? fetched : undefined;
    },
  });

  const items = useMemo(() => search.data?.pages.flatMap((page) => page.data ?? []) ?? [], [search.data]);
  const total = search.data?.pages[0]?.count ?? 0;
  const error = search.data?.pages[0]?.error;
  const stolenCount = items.filter((item) => item.status === 'stolen').length;

  const run = async (value = input) => {
    const query = value.trim();
    if (query.replace(/\s+/g, '').length < MIN_QUERY) return;
    Keyboard.dismiss();
    setInput(query);
    setSubmitted(query);
    setRecent(await addRecentSearch(query));
  };

  const header = (
    <View>
      <PageHeader
        title="Registry"
        subtitle="Check a serial number before you buy. Every record shows whether the item has been reported stolen."
      />
      <Input
        icon={Search}
        value={input}
        onChangeText={setInput}
        placeholder="Serial number, IMEI, VIN or item name"
        returnKeyType="search"
        onSubmitEditing={() => run()}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        containerClassName="mb-3"
      />
      <Button
        label="Search registry"
        size="lg"
        fullWidth
        disabled={input.trim().length < MIN_QUERY}
        loading={search.isFetching && !search.isFetchingNextPage && !!submitted}
        onPress={() => run()}
      />

      {submitted ? (
        <View className="mb-4 mt-6">
          <FilterChips<StatusFilter>
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All results' },
              { value: 'stolen', label: 'Reported stolen' },
              { value: 'safe', label: 'Not reported' },
              { value: 'unknown', label: 'Flagged' },
            ]}
          />
          {!search.isLoading && items.length > 0 ? (
            <Text variant="footnote" tone="muted" className="mt-4">
              {total} {total === 1 ? 'record' : 'records'} for “{submitted}”
              {stolenCount > 0 ? ` · ${stolenCount} reported stolen` : ''}
            </Text>
          ) : null}
        </View>
      ) : recent.length > 0 ? (
        <View className="mt-7">
          <View className="mb-2 flex-row items-center justify-between">
            <Text variant="title2">Recent searches</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={async () => {
                await clearRecentSearches();
                setRecent([]);
              }}
            >
              <Text variant="callout" tone="brand" className="font-semibold">
                Clear
              </Text>
            </Pressable>
          </View>
          {recent.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={`Search ${value} again`}
              onPress={() => run(value)}
              className="min-h-[48px] flex-row items-center border-b border-border active:opacity-70"
              style={{ gap: 12 }}
            >
              <Clock size={17} color={colors.mutedForeground} />
              <Text variant="callout" className="flex-1" numberOfLines={1}>
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {error ? <ErrorState title="Search didn't go through" className="mb-4" onRetry={() => search.refetch()} /> : null}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={submitted ? items : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ResultRow item={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !submitted ? (
            recent.length === 0 ? (
              <View className="mt-8" style={{ gap: 14 }}>
                {[
                  { icon: ScanSearch, title: 'Search by serial', body: 'An IMEI, VIN or serial plate number finds the exact record.' },
                  { icon: ShieldAlert, title: 'Reported stolen', body: "Don't buy it. The registered owner is listed so the item can be returned." },
                  { icon: ShieldCheck, title: 'Not reported stolen', body: 'No theft report on file. Still confirm the seller is the registered owner.' },
                ].map((tip) => (
                  <View key={tip.title} className="flex-row" style={{ gap: 12 }}>
                    <tip.icon size={20} color={colors.brand} style={{ marginTop: 1 }} />
                    <View className="flex-1">
                      <Text variant="subhead">{tip.title}</Text>
                      <Text variant="footnote" tone="muted" className="mt-0.5">
                        {tip.body}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null
          ) : search.isLoading ? (
            <View style={{ gap: 10 }}>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} height={116} radius={16} />
              ))}
            </View>
          ) : error ? null : (
            <EmptyState
              icon={ScanSearch}
              title="No records found"
              message={`Nothing in the registry matches “${submitted}”. An unregistered item isn't proof it's safe — ask the seller for proof of ownership.`}
            />
          )
        }
        ListFooterComponent={
          search.isFetchingNextPage ? (
            <View className="py-6">
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : null
        }
        onEndReached={() => {
          if (search.hasNextPage && !search.isFetchingNextPage) search.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
      />
    </Screen>
  );
}
