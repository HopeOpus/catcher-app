import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Hash, Tag } from 'lucide-react-native';
import { PhotoGrid } from '@/components/property/PhotoGrid';
import { Banner, Button, FilterChips, Input, ScrollBody, SegmentedControl, Skeleton, Text } from '@/components/ui';
import { CATEGORIES } from '@/components/item/register/constants';
import { uploadLocalImages } from '@/components/item/register/storage';
import type { Img } from '@/components/item/register/types';
import { getPropertyImageUrls } from '@/lib/property-dto';
import { useGetProperty, useUpdateProperty } from '@/services/api-hooks';
import type { PropertyStatus, PropertyType, PropertyWritePayload } from '@/types/mobile-api';

export default function EditPropertyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading } = useGetProperty(id);
  const property = data?.data;
  const updateProperty = useUpdateProperty();

  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [type, setType] = useState<PropertyType>('Electronics');
  const [status, setStatus] = useState<PropertyStatus>('Active');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<Img[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!property) return;
    setName(property.name ?? '');
    setSerial(property.serial_number ?? '');
    setType((property.type ?? 'Electronics') as PropertyType);
    setStatus(property.status ?? 'Active');
    setDescription(property.description ?? '');
    setImages(getPropertyImageUrls(property).map((uri) => ({ id: uri, kind: 'url', uri, base64: null }) as Img));
  }, [property]);

  const save = async () => {
    if (!property) return;
    setError(null);
    if (!name.trim()) return setError('Give the property a name.');
    if (!serial.trim()) return setError('The serial number is required — it is how buyers find the record.');

    try {
      setUploading(images.some((image) => image.kind === 'file'));
      const processed = await uploadLocalImages(images);
      setUploading(false);
      const urls = processed.map((image) => image.uri);

      const payload: PropertyWritePayload = {
        name: name.trim(),
        serial_number: serial.trim(),
        type,
        status,
        description: description.trim() || null,
        photo_urls: urls,
        photo_url: urls[0] || null,
      };

      const result = await updateProperty.mutateAsync({ id: property.id, data: payload });
      if (result.error) throw new Error(result.message || "We couldn't save your changes.");

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.back();
    } catch (err) {
      setUploading(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(err instanceof Error ? err.message : "We couldn't save your changes.");
    }
  };

  const changeStatus = (next: PropertyStatus) => {
    if (next === 'Stolen' && status !== 'Stolen') {
      Alert.alert(
        'File a stolen report instead?',
        'A report records where and when it was taken, which helps if the item turns up. You can still just change the status.',
        [
          { text: 'Change status only', onPress: () => setStatus('Stolen') },
          {
            text: 'File a report',
            onPress: () => router.replace({ pathname: '/reports/new', params: { propertyId: id } }),
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    setStatus(next);
  };

  const busy = uploading || updateProperty.isPending;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <Stack.Screen
        options={{
          title: 'Edit property',
          presentation: 'modal',
          headerLeft: () => (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.back()}>
              <Text variant="callout" tone="brand">
                Cancel
              </Text>
            </Pressable>
          ),
        }}
      />
      <ScrollBody>
        {isLoading ? (
          <View className="mt-4" style={{ gap: 12 }}>
            <Skeleton height={98} radius={14} />
            <Skeleton height={48} radius={12} />
            <Skeleton height={48} radius={12} />
          </View>
        ) : (
          <>
            <Text variant="footnote" className="mb-2 mt-4 font-semibold">
              Photos
            </Text>
            <PhotoGrid images={images} onChange={setImages} />

            <View className="mt-6">
              <Input label="Name" icon={Tag} value={name} onChangeText={setName} placeholder="e.g. iPhone 15 Pro" />
              <Input
                label="Serial number"
                icon={Hash}
                value={serial}
                onChangeText={setSerial}
                placeholder="IMEI, VIN or serial"
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>

            <Text variant="footnote" className="mb-2 font-semibold">
              Type
            </Text>
            <FilterChips<PropertyType>
              className="mb-5"
              value={type}
              onChange={setType}
              options={CATEGORIES.map((category) => ({ value: category as PropertyType, label: category }))}
            />

            <Text variant="footnote" className="mb-2 font-semibold">
              Status
            </Text>
            <SegmentedControl<PropertyStatus>
              className="mb-5"
              value={status}
              onChange={changeStatus}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Flagged', label: 'Flagged' },
                { value: 'Stolen', label: 'Stolen' },
              ]}
            />

            <Input
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Colour, distinguishing marks, accessories…"
              multiline
            />

            {error ? <Banner tone="destructive" title="Changes not saved" message={error} className="mb-4" /> : null}

            <Button
              label={uploading ? 'Uploading photos…' : 'Save changes'}
              size="lg"
              fullWidth
              loading={busy && !uploading}
              disabled={busy}
              onPress={save}
            />
          </>
        )}
      </ScrollBody>
    </KeyboardAvoidingView>
  );
}
