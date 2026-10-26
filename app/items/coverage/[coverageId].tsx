import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ReceiptText, ShieldOff } from 'lucide-react-native';
import { PlanPicker } from '@/components/plans/PlanPicker';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import {
  Badge,
  Banner,
  Card,
  DetailRow,
  EmptyState,
  ListGroup,
  ListRow,
  ScrollBody,
  SectionHeader,
  Skeleton,
  Text,
} from '@/components/ui';
import { useGetBillingReceipts, useGetCoverage } from '@/services/api-hooks';
import { decodeSnapshotParam, encodeSnapshotParam } from '@/lib/checkout-artifacts';
import { coverageStatusUi } from '@/lib/status-ui';
import { formatDate, formatNairaFromKobo } from '@/lib/utils';
import type { CheckoutArtifactsSnapshot, PropertyCoverageRecord } from '@/types/mobile-api';

export default function CoverageDetailScreen() {
  const { coverageId, snapshot } = useLocalSearchParams<{ coverageId: string; snapshot?: string }>();
  const queryClient = useQueryClient();
  const decoded = useMemo(() => decodeSnapshotParam<CheckoutArtifactsSnapshot>(snapshot), [snapshot]);
  const coverageQuery = useGetCoverage(coverageId ?? '');

  useEffect(() => {
    if (decoded?.billingReceipt?.receiptNumber) {
      queryClient.setQueryData(['getBillingReceipt', decoded.billingReceipt.receiptNumber], {
        data: decoded.billingReceipt,
        error: null,
        status: 200,
        message: '',
      });
    }
  }, [decoded, queryClient]);

  const coverage: PropertyCoverageRecord | null = coverageQuery.data?.data ?? decoded?.coverage ?? null;
  const property = coverage?.property ?? decoded?.property ?? null;
  const receiptsQuery = useGetBillingReceipts({ propertyId: coverage?.propertyId, limit: 20 });
  const receipt =
    decoded?.billingReceipt ?? (receiptsQuery.data?.data ?? []).find((item) => item.reference && item.reference === coverage?.paystackReference) ?? null;

  if (coverageQuery.isLoading && !coverage) {
    return (
      <ScrollBody>
        <Skeleton height={64} radius={16} className="mt-2" />
        <Skeleton height={180} radius={16} className="mt-4" />
      </ScrollBody>
    );
  }

  if (!coverage || !property) {
    return (
      <ScrollBody>
        <EmptyState className="mt-6" icon={ShieldOff} title="Plan not found" message="We couldn't load this property plan." actionLabel="Go back" onAction={() => router.back()} />
      </ScrollBody>
    );
  }

  const status = coverageStatusUi(coverage.status);
  const canRenew = coverage.status !== 'scheduled' && coverage.status !== 'cancelled';

  return (
    <ScrollBody refreshing={coverageQuery.isRefetching} onRefresh={() => coverageQuery.refetch()}>
      <View className="mt-2 flex-row items-center" style={{ gap: 12 }}>
        <PropertyThumb uri={property.photoUrl} type={property.type} size={56} />
        <View className="flex-1">
          <Text variant="heading" numberOfLines={1}>
            {property.name}
          </Text>
          <Text variant="footnote" tone="muted" numberOfLines={1}>
            {property.type} · {property.serialNumber}
          </Text>
        </View>
      </View>

      <Card className="mt-5">
        <View className="flex-row items-center justify-between">
          <Text variant="title2">{coverage.planName}</Text>
          <Badge label={status.label} tone={status.tone} />
        </View>
        <Text variant="callout" tone="muted" className="mt-1">
          {coverage.priceNgnKobo ? formatNairaFromKobo(coverage.priceNgnKobo) : 'Free'}
        </Text>
      </Card>

      {coverage.status === 'grace' ? (
        <Banner
          className="mt-3"
          tone="warning"
          title="In the grace period"
          message={`Renew before ${formatDate(coverage.graceEndsAt)} or the property is archived and drops out of the registry.`}
        />
      ) : coverage.status === 'archived' ? (
        <Banner className="mt-3" tone="destructive" title="Archived" message="Renew with a paid plan to restore this property to the registry." />
      ) : null}

      <SectionHeader title="Timeline" />
      <Card padded={false}>
        <DetailRow label="Started" value={formatDate(coverage.startsAt)} />
        <View className="mx-4 h-px bg-border" />
        <DetailRow label="Expires" value={formatDate(coverage.expiresAt, 'No expiry')} />
        <View className="mx-4 h-px bg-border" />
        <DetailRow label="Grace ends" value={formatDate(coverage.graceEndsAt, '—')} />
        {coverage.paystackReference ? (
          <>
            <View className="mx-4 h-px bg-border" />
            <DetailRow label="Payment ref" value={coverage.paystackReference} mono />
          </>
        ) : null}
      </Card>

      {receipt ? (
        <ListGroup className="mt-4">
          <ListRow
            icon={ReceiptText}
            title={`Receipt ${receipt.receiptNumber}`}
            subtitle={formatDate(receipt.issuedAt)}
            onPress={() =>
              router.push({
                pathname: '/items/receipts/[receiptNumber]',
                params: decoded
                  ? { receiptNumber: receipt.receiptNumber, snapshot: encodeSnapshotParam(decoded) }
                  : { receiptNumber: receipt.receiptNumber },
              })
            }
          />
        </ListGroup>
      ) : null}

      {canRenew ? (
        <>
          <SectionHeader title={coverage.status === 'archived' ? 'Restore with a plan' : 'Renew early'} />
          <Text variant="footnote" tone="muted" className="mb-3">
            Renewing early extends coverage from the current expiry date.
          </Text>
          <PlanPicker
            propertyId={coverage.propertyId}
            propertyName={property.name}
            allowFree={false}
            onDone={() => coverageQuery.refetch()}
          />
        </>
      ) : null}
    </ScrollBody>
  );
}
