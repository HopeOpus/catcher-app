import React, { useMemo } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ReceiptText, Share2 } from 'lucide-react-native';
import { CatcherLogo } from '@/components/brand/CatcherMark';
import { Badge, Card, DetailRow, EmptyState, ListGroup, ListRow, ScrollBody, Skeleton, Text } from '@/components/ui';
import { useGetBillingReceipt } from '@/services/api-hooks';
import { decodeSnapshotParam } from '@/lib/checkout-artifacts';
import { formatDate, formatDateTime, formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { CheckoutArtifactsSnapshot } from '@/types/mobile-api';

export default function ReceiptScreen() {
  const { colors } = useThemedColors();
  const { receiptNumber, snapshot } = useLocalSearchParams<{ receiptNumber: string; snapshot?: string }>();
  const decoded = useMemo(() => decodeSnapshotParam<CheckoutArtifactsSnapshot>(snapshot), [snapshot]);
  const query = useGetBillingReceipt(receiptNumber ?? '');
  const receipt = query.data?.data ?? decoded?.billingReceipt ?? null;
  const property = receipt?.property ?? decoded?.property ?? null;

  if (query.isLoading && !receipt) {
    return (
      <ScrollBody>
        <Skeleton height={320} radius={20} className="mt-2" />
      </ScrollBody>
    );
  }

  if (!receipt) {
    return (
      <ScrollBody>
        <EmptyState className="mt-6" icon={ReceiptText} title="Receipt not found" actionLabel="Go back" onAction={() => router.back()} />
      </ScrollBody>
    );
  }

  const amount = formatNairaFromKobo(receipt.amountKobo);
  const share = () =>
    Share.share({
      message: [
        `Catcher receipt ${receipt.receiptNumber}`,
        `${receipt.planName} plan — ${amount}`,
        property ? `${property.name} (${property.serialNumber})` : null,
        `Issued ${formatDate(receipt.issuedAt)}`,
        receipt.reference ? `Reference ${receipt.reference}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    });

  return (
    <ScrollBody>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Share receipt" hitSlop={10} onPress={share}>
              <Share2 size={20} color={colors.brand} />
            </Pressable>
          ),
        }}
      />
      <Card className="mt-2 p-5">
        <View className="flex-row items-start justify-between">
          <CatcherLogo size={22} />
          {receipt.transactionStatus ? <Badge label={receipt.transactionStatus} tone="success" /> : <Badge label="Paid" tone="success" />}
        </View>
        <Text variant="footnote" tone="muted" className="mt-6">
          Amount paid
        </Text>
        <Text variant="display" style={{ fontVariant: ['tabular-nums'] }}>
          {amount}
        </Text>
        <Text variant="callout" tone="muted" className="mt-1">
          {receipt.planName} plan · {formatDateTime(receipt.issuedAt)}
        </Text>

        <View className="-mx-5 mt-5 border-t border-dashed border-input" />

        <View className="-mx-4 mt-2">
          <DetailRow label="Receipt no." value={receipt.receiptNumber} mono />
          {receipt.reference ? <DetailRow label="Reference" value={receipt.reference} mono /> : null}
          <DetailRow label="Coverage" value={`${formatDate(receipt.startsAt)} – ${formatDate(receipt.expiresAt, 'no expiry')}`} />
          <DetailRow label="Currency" value={receipt.currency} />
        </View>
      </Card>

      {property ? (
        <ListGroup className="mt-5" title="Property">
          <ListRow
            title={property.name}
            subtitle={`${property.type} · ${property.serialNumber}`}
            onPress={() => router.push(`/items/${property.id}`)}
          />
        </ListGroup>
      ) : null}
    </ScrollBody>
  );
}
