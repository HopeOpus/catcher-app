import React from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Camera, ImagePlus, Star, X } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { Img } from '@/components/item/register/types';

export const MAX_PHOTOS = 6;

type Props = {
  images: Img[];
  onChange: (images: Img[]) => void;
  max?: number;
};

/** Photo picker grid. The first image is the cover; long-press another to promote it. */
export function PhotoGrid({ images, onChange, max = MAX_PHOTOS }: Props) {
  const { colors } = useThemedColors();
  const remaining = max - images.length;

  const addFrom = async (source: 'library' | 'camera') => {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        source === 'camera' ? 'Camera access needed' : 'Photo access needed',
        'Allow access in Settings to add photos of your property.'
      );
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
      allowsMultipleSelection: source === 'library',
      selectionLimit: remaining,
    };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return;

    const existing = new Set(images.map((image) => image.uri));
    const picked: Img[] = result.assets
      .filter((asset) => asset.uri && !existing.has(asset.uri))
      .map((asset) => ({
        id: asset.assetId || asset.uri,
        kind: 'file',
        uri: asset.uri,
        filename: asset.fileName,
        base64: asset.base64 ?? null,
      }));
    if (picked.length) onChange([...images, ...picked].slice(0, max));
  };

  const promptAdd = () => {
    Alert.alert('Add photos', undefined, [
      { text: 'Take photo', onPress: () => addFrom('camera') },
      { text: 'Choose from library', onPress: () => addFrom('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const makeCover = (id: string) => {
    const index = images.findIndex((image) => image.id === id);
    if (index <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const copy = [...images];
    const [cover] = copy.splice(index, 1);
    onChange([cover, ...copy]);
  };

  if (images.length === 0) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add photos"
        onPress={promptAdd}
        className="items-center rounded-2xl border border-dashed border-input bg-card px-6 py-8 active:bg-muted"
      >
        <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-accent">
          <Camera size={24} color={colors.brand} />
        </View>
        <Text variant="subhead">Add photos</Text>
        <Text variant="footnote" tone="muted" className="mt-1 text-center">
          Clear photos of the item and its serial plate help prove ownership. Up to {max}.
        </Text>
      </Pressable>
    );
  }

  return (
    <View>
      <View className="flex-row flex-wrap" style={{ gap: 10 }}>
        {images.map((image, index) => (
          <Pressable
            key={image.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={index === 0 ? 'Cover photo' : `Photo ${index + 1}. Long press to make it the cover.`}
            onLongPress={() => makeCover(image.id)}
            delayLongPress={300}
          >
            <Image source={{ uri: image.uri }} style={{ width: 98, height: 98, borderRadius: 14 }} contentFit="cover" />
            {index === 0 ? (
              <View className="absolute bottom-1.5 left-1.5 flex-row items-center rounded-full bg-black/60 px-2 py-0.5" style={{ gap: 3 }}>
                <Star size={10} color="#FFFFFF" fill="#FFFFFF" />
                <Text variant="caption" className="font-semibold text-white" maxFontSizeMultiplier={1}>
                  Cover
                </Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove photo"
              hitSlop={8}
              onPress={() => onChange(images.filter((item) => item.id !== image.id))}
              className="absolute -right-2 -top-2 h-6 w-6 items-center justify-center rounded-full bg-foreground"
            >
              <X size={14} color={colors.background} strokeWidth={3} />
            </Pressable>
          </Pressable>
        ))}
        {remaining > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add more photos"
            onPress={promptAdd}
            className="h-[98px] w-[98px] items-center justify-center rounded-[14px] border border-dashed border-input bg-card active:bg-muted"
          >
            <ImagePlus size={22} color={colors.brand} />
            <Text variant="caption" tone="muted" className="mt-1">
              {images.length}/{max}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {images.length > 1 ? (
        <Text variant="caption" tone="muted" className="mt-2">
          Long-press a photo to make it the cover.
        </Text>
      ) : null}
    </View>
  );
}
