import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { CreditCard, Mail, PackageX, ReceiptText, ShieldAlert, Siren, Trash2 } from 'lucide-react-native';
import { PropertyQrCard } from '@/components/property/PropertyQrCard';
import { propertyTypeIcon } from '@/components/property/PropertyThumb';
import {
  Badge,
  Banner,
  Button,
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
import {
  useDeleteProperty,
  useEmailPropertyCertificate,
  useGetBillingReceipts,
  useGetProperty,
  useGetPropertyCoverages,
  useGetStolenReports,
} from '@/services/api-hooks';
import { getPropertyImageUrls } from '@/lib/property-dto';
import { coverageStatusUi, propertyStatusUi, reportStatusUi } from '@/lib/status-ui';
import { formatDate, formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

function Gallery({ urls, type }: { urls: string[]; type: string }) {
  const { width } = useWindowDimensions();
  const { colors } = useThemedColors();
  const [index, setIndex] = useState(0);
  const size = width - 40;
  const Icon = propertyTypeIcon(type);

  if (urls.length === 0) {
    return (
      <View className="items-center justify-center rounded-3xl bg-accent" style={{ height: size * 0.62 }}>
        <Icon size={56} color={colors.brand} strokeWidth={1.5} />
        <Text variant="footnote" tone="muted" className="mt-3">
          No photos yet
        </Text>
      </View>
    );
  }

  return (
    <View>
      <FlatList
        data={urls}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(uri) => uri}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / size))}
        style={{ borderRadius: 24, overflow: 'hidden' }}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item }}
            style={{ width: size, height: size * 0.75 }}
            contentFit="cover"
            transition={200}
            accessibilityLabel="Property photo"
          />
        )}
      />
      {urls.length > 1 ? (
        <View className="absolute bottom-3 self-center flex-row rounded-full bg-black/45 px-2.5 py-1.5" style={{ gap: 5 }}>
          {urls.map((uri, dot) => (
            <View key={uri} className="h-1.5 rounded-full bg-white" style={{ width: dot === index ? 16 : 6, opacity: dot === index ? 1 : 0.55 }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const propertyQuery = useGetProperty(id);
  const coveragesQuery = useGetPropertyCoverages({ propertyId: id, limit: 20 });
  const receiptsQuery = useGetBillingReceipts({ propertyId: id, limit: 5 });
  const reportsQuery = useGetStolenReports({ propertyId: id });
  const deleteProperty = useDeleteProperty();
  const emailCertificate = useEmailPropertyCertificate();

  const property = propertyQuery.data?.data;
  const coverages = useMemo(() => coveragesQuery.data?.data ?? [], [coveragesQuery.data]);
  const current = coverages.find((c) => c.status === 'active' || c.status === 'grace') ?? coverages.find((c) => c.status === 'scheduled');
  const receipts = receiptsQuery.data?.data ?? [];
  const reports = reportsQuery.data?.data ?? [];
  const openReport = reports.find((report) => report.status !== 'Resolved');

  const refetch = () => {
    propertyQuery.refetch();
    coveragesQuery.refetch();
    receiptsQuery.refetch();
    reportsQuery.refetch();
  };

  const sendCertificate = async () => {
    if (!property) return;
    const result = await emailCertificate.mutateAsync(property.id);
    Alert.alert(result.error ? "Couldn't send certificate" : 'Certificate sent', result.message);
  };

  const confirmDelete = () => {
    if (!property) return;
    Alert.alert(
      `Delete ${property.name}?`,
      'Its ownership record, photos and plan history are removed from Catcher. This can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteProperty.mutateAsync(property.id);
            if (result.error) {
              Alert.alert("Couldn't delete property", result.message);
              return;
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            router.back();
          },
        },
      ]
    );
  };

  if (propertyQuery.isLoading) {
    return (
      <ScrollBody>
        <Skeleton height={240} radius={24} className="mt-2" />
        <Skeleton width="60%" height={26} className="mt-5" />
        <Skeleton width="40%" height={14} className="mt-3" />
      </ScrollBody>
    );
  }

  if (!property) {
    return (
      <ScrollBody>
        <EmptyState
          className="mt-6"
          icon={PackageX}
          title="Property not found"
          message="It may have been deleted, archived, or belong to a different account."
          actionLabel="Back to properties"
          onAction={() => router.back()}
        />
      </ScrollBody>
    );
  }

  const status = propertyStatusUi(property.status);
  const plan = current ? coverageStatusUi(current.status) : null;
  const isStolen = property.status === 'Stolen';

  return (
    <>
      <Stack.Screen
        options={{
          title: property.name,
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push(`/items/edit/${property.id}`)}>
              <Text variant="callout" tone="brand" className="font-semibold">
                Edit
              </Text>
            </Pressable>
          ),
        }}
      />
      <ScrollBody refreshing={propertyQuery.isRefetching} onRefresh={refetch}>
        <View className="mt-2">
          <Gallery urls={getPropertyImageUrls(property)} type={property.type} />
        </View>

        <View className="mt-5 flex-row flex-wrap" style={{ gap: 6 }}>
          <Badge label={status.label} tone={status.tone} icon={status.icon} />
          {plan && current ? <Badge label={`${current.planName} · ${plan.label}`} tone={plan.tone} /> : <Badge label="No active plan" tone="neutral" />}
        </View>
        <Text variant="title" className="mt-3" accessibilityRole="header">
          {property.name}
        </Text>
        <Text variant="callout" tone="muted" className="mt-1" selectable>
          {property.type} · Serial {property.serial_number}
        </Text>

        {isStolen ? (
          <Banner
            className="mt-5"
            tone="destructive"
            icon={ShieldAlert}
            title="Reported stolen"
            message={
              openReport
                ? `Reported ${formatDate(openReport.date_reported)} near ${openReport.location}. Buyers who search this serial see the warning.`
                : 'Buyers who search this serial number see a theft warning.'
            }
          />
        ) : null}

        <View className="mt-5" style={{ gap: 10 }}>
          <Button
            label={current ? 'Manage property plan' : 'Choose a plan'}
            icon={CreditCard}
            size="lg"
            fullWidth
            onPress={() =>
              current
                ? router.push(`/items/coverage/${current.id}`)
                : router.push({ pathname: '/wallet/subscriptions', params: { property: property.id } })
            }
          />
          {!isStolen ? (
            <Button
              label="Report stolen"
              icon={Siren}
              variant="destructive-soft"
              size="lg"
              fullWidth
              onPress={() => router.push({ pathname: '/reports/new', params: { propertyId: property.id } })}
            />
          ) : null}
        </View>

        <SectionHeader title="Details" />
        <Card padded={false}>
          <DetailRow label="Serial number" value={property.serial_number} mono />
          <View className="mx-4 h-px bg-border" />
          <DetailRow label="Type" value={property.type} />
          <View className="mx-4 h-px bg-border" />
          <DetailRow label="Registered" value={formatDate(property.date_registered)} />
          {current ? (
            <>
              <View className="mx-4 h-px bg-border" />
              <DetailRow
                label={current.status === 'grace' ? 'Grace ends' : 'Plan renews'}
                value={formatDate(current.status === 'grace' ? current.graceEndsAt : current.expiresAt, 'No expiry')}
              />
            </>
          ) : null}
        </Card>
        {property.description ? (
          <Card className="mt-3">
            <Text variant="footnote" tone="muted" className="mb-1 font-semibold">
              Description
            </Text>
            <Text variant="callout" selectable>
              {property.description}
            </Text>
          </Card>
        ) : null}

        {property.verification_slug ? (
          <>
            <SectionHeader title="QR code" />
            <PropertyQrCard key={property.verification_slug} slug={property.verification_slug} propertyName={property.name} />
          </>
        ) : null}

        {property.certificate_available ? (
          <>
            <SectionHeader title="Certificate" />
            <Card>
              <Text variant="callout" tone="muted">
                Your Global Digital Identity Certificate is a PDF with this property’s details and QR code.
              </Text>
              <View className="mt-4">
                <Button
                  label="Email my certificate"
                  icon={Mail}
                  variant="secondary"
                  fullWidth
                  loading={emailCertificate.isPending}
                  onPress={sendCertificate}
                />
              </View>
            </Card>
          </>
        ) : null}

        <SectionHeader title="Payment history" />
        {receiptsQuery.isLoading ? (
          <Skeleton height={64} radius={16} />
        ) : receipts.length === 0 ? (
          <Card>
            <Text variant="callout" tone="muted">
              No payments yet for this property.
            </Text>
          </Card>
        ) : (
          <ListGroup className="mb-0">
            {receipts.map((receipt) => (
              <ListRow
                key={receipt.id}
                icon={ReceiptText}
                title={`${receipt.planName} · ${formatNairaFromKobo(receipt.amountKobo)}`}
                subtitle={`${formatDate(receipt.issuedAt)} · ${receipt.receiptNumber}`}
                onPress={() => router.push(`/items/receipts/${receipt.receiptNumber}`)}
              />
            ))}
          </ListGroup>
        )}

        <SectionHeader title="Stolen report history" />
        {reports.length === 0 ? (
          <Card>
            <Text variant="callout" tone="muted">
              No theft reports filed for this property.
            </Text>
          </Card>
        ) : (
          <ListGroup className="mb-0">
            {reports.map((report) => {
              const reportStatus = reportStatusUi(report.status, report.status_label);
              return (
                <ListRow
                  key={report.id}
                  icon={Siren}
                  iconTone="destructive"
                  title={report.location}
                  subtitle={`Reported ${formatDate(report.date_reported)}`}
                  trailing={<Badge label={reportStatus.label} tone={reportStatus.tone} />}
                />
              );
            })}
          </ListGroup>
        )}

        <View className="mt-10">
          <Button
            label="Delete property"
            icon={Trash2}
            variant="destructive-ghost"
            fullWidth
            loading={deleteProperty.isPending}
            onPress={confirmDelete}
          />
        </View>
      </ScrollBody>
    </>
  );
}
