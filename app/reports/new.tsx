import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Check, MapPin, X } from 'lucide-react-native';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import { Banner, Button, EmptyState, Input, Skeleton, Text } from '@/components/ui';
import { uploadLocalImages } from '@/components/item/register/storage';
import type { Img } from '@/components/item/register/types';
import { useCreateStolenReport, useGetProperties } from '@/services/api-hooks';
import { getPropertyCoverUrl } from '@/lib/property-dto';
import { cn } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

const MAX_EVIDENCE = 4;

export default function NewReportScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemedColors();
  const params = useLocalSearchParams<{ propertyId?: string }>();
  const propertiesQuery = useGetProperties({ limit: 100 });
  const createReport = useCreateStolenReport();

  const [propertyId, setPropertyId] = useState<string | null>(params.propertyId ?? null);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState<Img[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const properties = useMemo(
    () => (propertiesQuery.data?.data ?? []).filter((property) => property.status !== 'Stolen'),
    [propertiesQuery.data]
  );
  const preselected = params.propertyId ? (propertiesQuery.data?.data ?? []).find((p) => p.id === params.propertyId) : null;
  const choices = preselected ? [preselected] : properties;

  const pickEvidence = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_EVIDENCE - evidence.length,
      quality: 0.8,
    });
    if (result.canceled) return;
    const picked: Img[] = result.assets.map((asset, index) => ({
      id: `${Date.now()}-${index}`,
      kind: 'file',
      uri: asset.uri,
      filename: asset.fileName ?? null,
    }));
    setEvidence((current) => [...current, ...picked].slice(0, MAX_EVIDENCE));
  };

  const submit = async () => {
    setError(null);
    if (!propertyId) {
      setError('Choose the property that was stolen.');
      return;
    }
    if (!location.trim()) {
      setLocationError('Say where it was stolen, even roughly.');
      return;
    }

    try {
      setUploading(evidence.length > 0);
      const uploaded = evidence.length ? await uploadLocalImages(evidence) : [];
      setUploading(false);

      const result = await createReport.mutateAsync({
        property_id: propertyId,
        location: location.trim(),
        description: description.trim() || null,
        evidence_urls: uploaded.map((image) => image.uri),
      });

      if (result.error || !result.data) {
        throw new Error(typeof result.error === 'object' && result.error && 'message' in result.error ? String(result.error.message) : result.message);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert(
        'Report filed',
        `${result.data.property_name} is now marked stolen. Anyone who searches its serial number will see the warning.`,
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err) {
      setUploading(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(err instanceof Error ? err.message : "We couldn't file the report. Try again.");
    }
  };

  const busy = uploading || createReport.isPending;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={10}>
              <Text variant="callout" tone="brand">
                Cancel
              </Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24 }}
      >
        <Text variant="callout" tone="muted" className="mb-6">
          Filing a report marks the property as stolen in the public registry, so buyers who check its serial number
          are warned.
        </Text>

        <Text variant="footnote" className="mb-2 font-semibold">
          Which property?
        </Text>
        {propertiesQuery.isLoading ? (
          <Skeleton height={64} radius={16} className="mb-6" />
        ) : choices.length === 0 ? (
          <EmptyState
            className="mb-6"
            icon={MapPin}
            title="Nothing to report"
            message="You don't have any active registered properties. Register one first so it can be flagged if stolen."
          />
        ) : (
          <View className="mb-6 overflow-hidden rounded-2xl border border-border bg-card">
            {choices.map((property, index) => {
              const selected = property.id === propertyId;
              return (
                <Pressable
                  key={property.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setPropertyId(property.id);
                    setError(null);
                  }}
                  className={cn('flex-row items-center px-4 py-3 active:bg-muted', index > 0 && 'border-t border-border')}
                  style={{ gap: 12 }}
                >
                  <PropertyThumb uri={getPropertyCoverUrl(property)} type={property.type} size={40} />
                  <View className="flex-1">
                    <Text variant="callout" className="font-medium" numberOfLines={1}>
                      {property.name}
                    </Text>
                    <Text variant="footnote" tone="muted" numberOfLines={1}>
                      {property.type} · {property.serial_number}
                    </Text>
                  </View>
                  <View
                    className={cn(
                      'h-6 w-6 items-center justify-center rounded-full border',
                      selected ? 'border-primary bg-primary' : 'border-input'
                    )}
                  >
                    {selected ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <Input
          label="Where was it stolen?"
          icon={MapPin}
          value={location}
          onChangeText={(value) => {
            setLocation(value);
            setLocationError(null);
          }}
          placeholder="e.g. Near Balogun Market, Lagos Island"
          error={locationError}
        />
        <Input
          label="What happened? (optional)"
          value={description}
          onChangeText={setDescription}
          placeholder="When it was taken, any witnesses, police report number…"
          multiline
        />

        <Text variant="footnote" className="mb-2 font-semibold">
          Evidence photos (optional)
        </Text>
        <View className="mb-6 flex-row flex-wrap" style={{ gap: 10 }}>
          {evidence.map((image) => (
            <View key={image.id}>
              <Image source={{ uri: image.uri }} style={{ width: 76, height: 76, borderRadius: 12 }} contentFit="cover" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
                hitSlop={8}
                onPress={() => setEvidence((current) => current.filter((item) => item.id !== image.id))}
                className="absolute -right-2 -top-2 h-6 w-6 items-center justify-center rounded-full bg-foreground"
              >
                <X size={14} color={colors.background} strokeWidth={3} />
              </Pressable>
            </View>
          ))}
          {evidence.length < MAX_EVIDENCE ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add evidence photos"
              onPress={pickEvidence}
              className="h-[76px] w-[76px] items-center justify-center rounded-xl border border-dashed border-input bg-card active:bg-muted"
            >
              <Camera size={22} color={colors.brand} />
              <Text variant="caption" tone="muted" className="mt-1">
                Add
              </Text>
            </Pressable>
          ) : null}
        </View>

        {error ? <Banner tone="destructive" title="Report not filed" message={error} className="mb-4" /> : null}

        <Button
          label={uploading ? 'Uploading photos…' : 'File stolen report'}
          variant="destructive"
          size="lg"
          fullWidth
          loading={busy && !uploading}
          disabled={busy || choices.length === 0}
          onPress={submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
