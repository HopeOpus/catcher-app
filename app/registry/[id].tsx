import React from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Mail, Phone, ScanSearch, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import {
  Avatar,
  Banner,
  Card,
  DetailRow,
  EmptyState,
  ListGroup,
  ListRow,
  ScrollBody,
  SectionHeader,
  Text,
} from '@/components/ui';
import { getRegistryResult } from '@/lib/registry-cache';
import { REGISTRY_STATUS } from '@/lib/status-ui';
import { formatDate } from '@/lib/utils';

export default function RegistryRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getRegistryResult(id);

  if (!item) {
    return (
      <ScrollBody>
        <EmptyState
          className="mt-6"
          icon={ScanSearch}
          title="Search again to view this record"
          message="Registry records open from search results."
          actionLabel="Back to search"
          onAction={() => router.back()}
        />
      </ScrollBody>
    );
  }

  const verdict = REGISTRY_STATUS[item.status] ?? REGISTRY_STATUS.unknown;
  const photos = (item.images?.length ? item.images : item.image_url ? [item.image_url] : []).filter(Boolean) as string[];
  const ownerName = item.registrar_name || item.owner || 'Registered owner';
  const email = item.registrar_email || item.email;
  const phone = item.registrar_phone || item.phone;

  return (
    <ScrollBody>
      <View className="mt-2 flex-row items-center" style={{ gap: 14 }}>
        <PropertyThumb uri={photos[0]} type={item.category} size={72} radius={18} />
        <View className="flex-1">
          <Text variant="title2" numberOfLines={2} accessibilityRole="header">
            {item.name}
          </Text>
          <Text variant="callout" tone="muted" className="mt-0.5" selectable>
            {item.category ?? 'Property'} · {item.serial_number}
          </Text>
        </View>
      </View>

      <Banner
        className="mt-5"
        tone={item.status === 'stolen' ? 'destructive' : item.status === 'safe' ? 'success' : 'warning'}
        icon={item.status === 'stolen' ? ShieldAlert : ShieldCheck}
        title={verdict.label}
        message={
          item.status === 'stolen'
            ? "The registered owner has reported this item stolen. Don't buy it — contact the owner or the police."
            : item.status === 'safe'
              ? 'No theft report is on file. Before buying, confirm the seller is the registered owner below.'
              : 'This record has been flagged for review. Ask the registered owner before buying.'
        }
      />

      {photos.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mt-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {photos.map((uri) => (
            <Image key={uri} source={{ uri }} style={{ width: 180, height: 135, borderRadius: 16 }} contentFit="cover" />
          ))}
        </ScrollView>
      ) : null}

      <SectionHeader title="Record" />
      <Card padded={false}>
        <DetailRow label="Serial number" value={item.serial_number} mono />
        <View className="mx-4 h-px bg-border" />
        <DetailRow label="Type" value={item.category} />
        <View className="mx-4 h-px bg-border" />
        <DetailRow label="Registered" value={formatDate(item.created_at)} />
        <View className="mx-4 h-px bg-border" />
        <DetailRow label="Last updated" value={formatDate(item.updated_at)} />
      </Card>
      {item.description ? (
        <Card className="mt-3">
          <Text variant="footnote" tone="muted" className="mb-1 font-semibold">
            Description
          </Text>
          <Text variant="callout" selectable>
            {item.description}
          </Text>
        </Card>
      ) : null}

      <SectionHeader title="Registered owner" />
      <ListGroup>
        <ListRow
          leading={<Avatar name={ownerName} uri={item.owner_avatar_url} size={40} />}
          title={ownerName}
          subtitle="Registrant"
        />
        {phone ? (
          <ListRow icon={Phone} title={phone} subtitle="Call the owner" onPress={() => Linking.openURL(`tel:${phone}`)} />
        ) : null}
        {email ? (
          <ListRow icon={Mail} title={email} subtitle="Email the owner" onPress={() => Linking.openURL(`mailto:${email}`)} />
        ) : null}
      </ListGroup>
    </ScrollBody>
  );
}
