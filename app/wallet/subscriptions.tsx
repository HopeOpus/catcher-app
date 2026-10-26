import React, { useMemo } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { CreditCard } from 'lucide-react-native';
import { PlanPicker } from '@/components/plans/PlanPicker';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import { Badge, Card, EmptyState, ErrorState, ListGroup, ListRow, ScrollBody, SectionHeader, Skeleton, Text } from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { useGetProperty, useGetPropertyCoverages } from '@/services/api-hooks';
import { getPropertyPlanDefinitions } from '@/lib/property-plans';
import { coverageStatusUi } from '@/lib/status-ui';
import { formatDate, formatNairaFromKobo } from '@/lib/utils';
import type { PropertyCoverageListItemRecord } from '@/types/mobile-api';

function latestPerProperty(coverages: PropertyCoverageListItemRecord[]) {
  const map = new Map<string, PropertyCoverageListItemRecord>();
  for (const coverage of coverages) {
    const existing = map.get(coverage.propertyId);
    if (!existing || new Date(coverage.startsAt).getTime() > new Date(existing.startsAt).getTime()) {
      map.set(coverage.propertyId, coverage);
    }
  }
  return Array.from(map.values());
}

export default function PropertyPlansScreen() {
  const params = useLocalSearchParams<{ property?: string }>();
  const { isBusiness } = useActiveAccount();
  const coveragesQuery = useGetPropertyCoverages({ limit: 100 });
  const targetQuery = useGetProperty(params.property ?? '');
  const coverages = useMemo(() => coveragesQuery.data?.data ?? [], [coveragesQuery.data]);
  const perProperty = useMemo(() => latestPerProperty(coverages), [coverages]);
  const plans = getPropertyPlanDefinitions(isBusiness ? 'business' : 'personal');

  const target = params.property ? targetQuery.data?.data : null;
  const targetHasCoverage = target ? coverages.some((coverage) => coverage.propertyId === target.id) : false;

  if (target) {
    return (
      <ScrollBody>
        <Stack.Screen options={{ title: 'Choose a plan' }} />
        <View className="mb-5 mt-2 flex-row items-center" style={{ gap: 12 }}>
          <PropertyThumb uri={target.photo_url} type={target.type} size={52} />
          <View className="flex-1">
            <Text variant="heading" numberOfLines={1}>
              {target.name}
            </Text>
            <Text variant="footnote" tone="muted">
              {target.type} · {target.serial_number}
            </Text>
          </View>
        </View>
        <PlanPicker
          propertyId={target.id}
          propertyName={target.name}
          allowFree={!isBusiness && !targetHasCoverage}
          onDone={() => router.back()}
        />
      </ScrollBody>
    );
  }

  return (
    <ScrollBody refreshing={coveragesQuery.isRefetching} onRefresh={() => coveragesQuery.refetch()}>
      <Text variant="callout" tone="muted" className="mb-4 mt-2">
        Each property needs its own plan to stay live in the registry. When a plan ends, there's a 7-day grace period before
        the property is archived.
      </Text>

      <Card padded={false}>
        {plans.map((plan, index) => (
          <View key={plan.code} className={index > 0 ? 'border-t border-border px-4 py-3.5' : 'px-4 py-3.5'}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center" style={{ gap: 8 }}>
                <Text variant="subhead">{plan.name}</Text>
                {plan.badge ? <Badge label={plan.badge} tone="brand" /> : null}
              </View>
              <Text variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {plan.priceNgnKobo ? formatNairaFromKobo(plan.priceNgnKobo) : 'Free'}
                <Text variant="footnote" tone="muted">
                  {plan.durationDays ? ` / ${plan.durationDays === 30 ? 'month' : 'year'}` : ''}
                </Text>
              </Text>
            </View>
            <Text variant="footnote" tone="muted" className="mt-1">
              {plan.description}
            </Text>
          </View>
        ))}
      </Card>

      <SectionHeader title="Your properties" />
      {coveragesQuery.data?.error ? <ErrorState title="Couldn't load plans" onRetry={() => coveragesQuery.refetch()} /> : null}
      {coveragesQuery.isLoading ? (
        <Skeleton height={160} radius={16} />
      ) : perProperty.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No plans yet"
          message="Plans appear here once you register a property and choose coverage."
          actionLabel="Register a property"
          onAction={() => router.push('/register')}
        />
      ) : (
        <ListGroup>
          {perProperty.map((coverage) => {
            const status = coverageStatusUi(coverage.status);
            return (
              <ListRow
                key={coverage.id}
                leading={<PropertyThumb uri={coverage.propertyPhotoUrl} type={coverage.propertyType} size={40} />}
                title={coverage.propertyName}
                subtitle={`${coverage.planName} · ${
                  coverage.status === 'grace'
                    ? `grace ends ${formatDate(coverage.graceEndsAt)}`
                    : coverage.expiresAt
                      ? `until ${formatDate(coverage.expiresAt)}`
                      : 'no expiry'
                }`}
                trailing={<Badge label={status.label} tone={status.tone} />}
                onPress={() => router.push(`/items/coverage/${coverage.id}`)}
              />
            );
          })}
        </ListGroup>
      )}
    </ScrollBody>
  );
}
