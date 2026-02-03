import StackHeader from "@/components/header.stack";
import { CATEGORIES, STATUSES } from "@/components/item/register/constants";
import { uploadLocalImages } from "@/components/item/register/storage";
import type { Img } from "@/components/item/register/types";
import { useThemedColors } from "@/hooks/useThemedColors";
import { useDeleteItem, useGetItem, useUpdateItem } from "@/services/api-hooks";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// ============================================================================
// STATUS CONFIGURATION
// ============================================================================
const statusConfig = {
  safe: {
    label: "Safe",
    icon: "shield-checkmark" as const,
    color: "#10b981",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    gradient: ["#059669", "#10b981"] as [string, string],
  },
  stolen: {
    label: "Stolen",
    icon: "alert-circle" as const,
    color: "#ef4444",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    gradient: ["#dc2626", "#ef4444"] as [string, string],
  },
  unknown: {
    label: "Unknown",
    icon: "help-circle" as const,
    color: "#f59e0b",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    gradient: ["#d97706", "#f59e0b"] as [string, string],
  },
};

// ============================================================================
// CATEGORY ICONS
// ============================================================================
const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Electronics: "laptop-outline",
  Jewelry: "diamond-outline",
  Vehicle: "car-outline",
  Document: "document-text-outline",
  Other: "ellipsis-horizontal-outline",
};

// ============================================================================
// PREMIUM INPUT FIELD
// ============================================================================
const PremiumInput: React.FC<{
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  colors: any;
  theme: string;
  delay?: number;
}> = ({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  multiline,
  colors,
  theme,
  delay = 0,
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).springify()}
      className="mb-4"
    >
      <View className="flex-row items-center mb-2">
        <Ionicons name={icon} size={14} color={colors.mutedForeground} />
        <Text className="text-xs font-medium text-muted-foreground ml-2 uppercase tracking-wide">
          {label}
        </Text>
      </View>

      <View
        className={`rounded-2xl overflow-hidden border ${
          isFocused ? "border-primary/50" : "border-border/30"
        }`}
      >
        <BlurView
          intensity={theme === "dark" ? 20 : 40}
          tint={theme === "dark" ? "dark" : "light"}
          style={{ paddingHorizontal: 16, paddingVertical: multiline ? 14 : 0 }}
        >
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            className={`text-foreground text-[15px] ${multiline ? "min-h-[100px]" : "h-12"}`}
            multiline={multiline}
            textAlignVertical={multiline ? "top" : "center"}
          />
        </BlurView>
      </View>
    </Animated.View>
  );
};

// ============================================================================
// CATEGORY CHIP
// ============================================================================
const CategoryChip: React.FC<{
  category: string;
  isSelected: boolean;
  onPress: () => void;
  index: number;
}> = ({ category, isSelected, onPress, index }) => {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const chipStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const icon = categoryIcons[category] || "ellipsis-horizontal-outline";

  return (
    <AnimatedPressable
      entering={FadeInUp.delay(100 + index * 40).springify()}
      style={chipStyle}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      className="mr-2 mb-2"
    >
      {isSelected ? (
        <LinearGradient
          colors={["#6366f1", "#8b5cf6"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 10,
            paddingHorizontal: 14,
            borderRadius: 14,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Ionicons name={icon} size={14} color="#ffffff" />
          <Text className="text-[12px] font-semibold text-white ml-2">
            {category}
          </Text>
        </LinearGradient>
      ) : (
        <View className="px-3.5 py-2.5 rounded-[14px] border border-border/40 flex-row items-center bg-muted/10">
          <Ionicons name={icon} size={14} color="#9ca3af" />
          <Text className="text-[12px] font-medium text-muted-foreground ml-2">
            {category}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
};

// ============================================================================
// STATUS SELECTOR CARD
// ============================================================================
const StatusSelectorCard: React.FC<{
  status: string;
  isSelected: boolean;
  onPress: () => void;
  index: number;
  theme: string;
}> = ({ status, isSelected, onPress, index, theme }) => {
  const config = statusConfig[status as keyof typeof statusConfig];
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.97);
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      entering={FadeInUp.delay(150 + index * 60).springify()}
      style={cardStyle}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      className="flex-1"
    >
      {isSelected ? (
        <LinearGradient
          colors={config.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 14,
            paddingHorizontal: 12,
            borderRadius: 16,
            alignItems: "center",
          }}
        >
          <Ionicons name={config.icon} size={22} color="#ffffff" />
          <Text className="text-white font-semibold text-[12px] mt-2">
            {config.label}
          </Text>
        </LinearGradient>
      ) : (
        <BlurView
          intensity={theme === "dark" ? 20 : 40}
          tint={theme === "dark" ? "dark" : "light"}
          style={{
            paddingVertical: 14,
            paddingHorizontal: 12,
            borderRadius: 16,
            alignItems: "center",
            borderWidth: 1,
            borderColor: "rgba(128,128,128,0.2)",
          }}
        >
          <Ionicons name={config.icon} size={22} color={config.color} />
          <Text className="text-muted-foreground font-medium text-[12px] mt-2">
            {config.label}
          </Text>
        </BlurView>
      )}
    </AnimatedPressable>
  );
};

// ============================================================================
// IMAGE GALLERY
// ============================================================================
const ImageGallery: React.FC<{
  images: Img[];
  onPickImages: () => void;
  onRemoveImage: (id: string) => void;
  onMakeCover: (id: string) => void;
  theme: string;
  colors: any;
}> = ({ images, onPickImages, onRemoveImage, onMakeCover, theme, colors }) => (
  <Animated.View entering={FadeInDown.delay(300).springify()}>
    <View className="flex-row items-center justify-between mb-3">
      <View className="flex-row items-center">
        <Ionicons
          name="images-outline"
          size={14}
          color={colors.mutedForeground}
        />
        <Text className="text-xs font-medium text-muted-foreground ml-2 uppercase tracking-wide">
          Photos
        </Text>
      </View>
      <TouchableOpacity
        onPress={onPickImages}
        className="flex-row items-center px-3 py-1.5 rounded-lg bg-primary/10"
      >
        <Ionicons name="add" size={14} color={colors.primary} />
        <Text className="text-[11px] font-medium text-primary ml-1">
          Add Photos
        </Text>
      </TouchableOpacity>
    </View>

    {images.length > 0 ? (
      <View className="flex-row flex-wrap -mx-1">
        {images.map((img, index) => (
          <Animated.View
            key={img.id}
            entering={FadeInUp.delay(index * 50).springify()}
            className="w-1/3 p-1"
          >
            <View className="aspect-square rounded-xl overflow-hidden border border-border/30 bg-muted/30">
              <Image
                source={{ uri: img.uri }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
              {/* Cover badge */}
              {index === 0 && (
                <View className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-primary">
                  <Text className="text-[8px] font-bold text-white">COVER</Text>
                </View>
              )}
              {/* Action buttons */}
              <View className="absolute bottom-1.5 right-1.5 flex-row gap-1">
                {index !== 0 && (
                  <TouchableOpacity
                    onPress={() => onMakeCover(img.id)}
                    className="w-6 h-6 rounded-full bg-black/60 items-center justify-center"
                  >
                    <Ionicons name="star" size={12} color="#ffffff" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => onRemoveImage(img.id)}
                  className="w-6 h-6 rounded-full bg-red-500/80 items-center justify-center"
                >
                  <Ionicons name="close" size={12} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        ))}
      </View>
    ) : (
      <Pressable onPress={onPickImages} className="rounded-2xl overflow-hidden">
        <LinearGradient
          colors={
            theme === "dark"
              ? ["rgba(99, 102, 241, 0.15)", "rgba(139, 92, 246, 0.1)"]
              : ["rgba(99, 102, 241, 0.1)", "rgba(139, 92, 246, 0.05)"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 28,
            alignItems: "center",
            borderRadius: 16,
            borderWidth: 2,
            borderStyle: "dashed",
            borderColor: "rgba(99, 102, 241, 0.3)",
          }}
        >
          <View className="w-12 h-12 rounded-full bg-primary/20 items-center justify-center mb-2">
            <Ionicons
              name="cloud-upload-outline"
              size={24}
              color={colors.primary}
            />
          </View>
          <Text className="text-sm font-medium text-primary">Add Photos</Text>
          <Text className="text-[11px] text-muted-foreground mt-1">
            Tap to select images from gallery
          </Text>
        </LinearGradient>
      </Pressable>
    )}

    {images.length > 0 && (
      <Text className="text-[10px] text-muted-foreground text-center mt-2">
        {images.length}/6 photos • Tap star to set as cover
      </Text>
    )}
  </Animated.View>
);

// ============================================================================
// SECTION CARD
// ============================================================================
const SectionCard: React.FC<{
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  children: React.ReactNode;
  theme: string;
  delay?: number;
}> = ({ title, icon, iconColor, children, theme, delay = 0 }) => (
  <Animated.View
    entering={FadeInDown.delay(delay).springify()}
    className="rounded-2xl overflow-hidden border border-border/30 mb-5"
  >
    <BlurView
      intensity={theme === "dark" ? 20 : 40}
      tint={theme === "dark" ? "dark" : "light"}
      style={{ padding: 18 }}
    >
      <View className="flex-row items-center mb-4">
        <View
          className="w-8 h-8 rounded-lg items-center justify-center mr-3"
          style={{ backgroundColor: `${iconColor}15` }}
        >
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
        <Text className="text-base font-semibold text-foreground">{title}</Text>
      </View>
      {children}
    </BlurView>
  </Animated.View>
);

// ============================================================================
// SKELETON LOADER
// ============================================================================
const SkeletonLoader: React.FC<{ theme: string }> = ({ theme }) => (
  <ScrollView contentContainerStyle={{ padding: 20 }}>
    {/* Cover skeleton */}
    <View className="h-52 w-full rounded-2xl bg-muted/50 mb-5" />

    {/* Title skeleton */}
    <View className="flex-row items-center justify-between mb-5">
      <View className="h-8 w-2/3 rounded-lg bg-muted/50" />
      <View className="h-10 w-20 rounded-lg bg-muted/40" />
    </View>

    {/* Section skeletons */}
    {[1, 2, 3].map((i) => (
      <View key={i} className="rounded-2xl border border-border/30 p-5 mb-5">
        <View className="flex-row items-center mb-4">
          <View className="w-8 h-8 rounded-lg bg-muted/50 mr-3" />
          <View className="h-5 w-32 rounded bg-muted/50" />
        </View>
        <View className="gap-y-3">
          <View className="h-12 rounded-xl bg-muted/40" />
          <View className="h-12 rounded-xl bg-muted/30" />
        </View>
      </View>
    ))}

    {/* Save button skeleton */}
    <View className="h-14 rounded-2xl bg-muted/50" />
  </ScrollView>
);

// ============================================================================
// NOT FOUND STATE
// ============================================================================
const NotFoundState: React.FC<{ colors: any }> = ({ colors }) => (
  <Animated.View
    entering={FadeIn.duration(300)}
    className="flex-1 items-center justify-center px-6 py-12"
  >
    <View className="w-20 h-20 rounded-full bg-muted/30 items-center justify-center mb-5">
      <Ionicons name="cube-outline" size={36} color={colors.mutedForeground} />
    </View>
    <Text className="text-lg font-semibold text-foreground mb-2">
      Item not found
    </Text>
    <Text className="text-sm text-muted-foreground text-center mb-6">
      This item may have been deleted or you don`t have access to view it.
    </Text>
    <TouchableOpacity
      onPress={() => router.replace("/items")}
      className="px-6 py-3 rounded-xl border border-border/60"
    >
      <Text className="text-sm font-medium text-foreground">Go to Items</Text>
    </TouchableOpacity>
  </Animated.View>
);

// ============================================================================
// MAIN SCREEN
// ============================================================================
const ItemDetailScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, colors } = useThemedColors();
  const { data, isLoading, isFetching } = useGetItem(id);
  const item = data?.data;
  const { mutate: updateItem, isPending: saving } = useUpdateItem();
  const { mutate: removeItem, isPending: deleting } = useDeleteItem();

  const [name, setName] = useState(item?.name ?? "");
  const [serial, setSerial] = useState(item?.serial_number ?? "");
  const [category, setCategory] = useState(item?.category ?? CATEGORIES[0]);
  const [status, setStatus] = useState(item?.status ?? STATUSES[0]);
  const [description, setDescription] = useState(item?.description ?? "");
  const [images, setImages] = useState<Img[]>([]);

  React.useEffect(() => {
    if (item) {
      setName(item.name || "");
      setSerial(item.serial_number || "");
      setCategory(item.category || CATEGORIES[0]);
      setStatus(item.status || STATUSES[0]);
      setDescription(item.description || "");
      const arr: string[] = (item as any).images || [];
      const initial = (
        arr.length
          ? arr
          : (item as any).image_url
            ? [(item as any).image_url]
            : []
      ).map(
        (url: string) =>
          ({ id: url, kind: "url", uri: url, base64: null }) as Img,
      );
      setImages(initial);
    }
  }, [item]);

  const coverUrl = images.length ? images[0].uri : null;
  const currentStatus =
    statusConfig[status as keyof typeof statusConfig] || statusConfig.unknown;

  const pickImages = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission required", "Allow access to pick images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.8,
      selectionLimit: 6 - images.length,
    });
    if (result.canceled) return;
    const existingUris = new Set(images.map((i) => i.uri));
    const picked: Img[] = result.assets
      .filter((a) => a.uri && !existingUris.has(a.uri))
      .map((a) => ({
        id: a.assetId || a.uri,
        kind: "file",
        uri: a.uri,
        filename: a.fileName,
        base64: a.base64 ?? null,
      }));
    if (picked.length) setImages((prev) => [...prev, ...picked].slice(0, 6));
  };

  const removeImage = (id: string) =>
    setImages((prev) => prev.filter((i) => i.id !== id));
  const makeCover = (id: string) =>
    setImages((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx <= 0) return prev;
      const copy = [...prev];
      const [itemImg] = copy.splice(idx, 1);
      return [itemImg, ...copy];
    });

  const onSave = async () => {
    if (!item) return;
    try {
      const processed = await uploadLocalImages(images);
      setImages(processed);
      const urls = processed.map((i) => i.uri);

      const payload: any = {
        name: name.trim(),
        serial_number: serial.trim(),
        category,
        status,
        description: description.trim() || null,
        images: urls,
        image_url: urls[0] || null,
      };
      updateItem(
        { id: item.id, data: payload },
        {
          onSuccess: (resp) => {
            if (resp.error) {
              Alert.alert(
                "Update failed",
                resp.message || "Could not update item",
              );
              return;
            }
            Alert.alert("Success", "Your item has been updated successfully.");
          },
          onError: (e) =>
            Alert.alert(
              "Update failed",
              e instanceof Error ? e.message : "Could not update item",
            ),
        },
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Image upload failed";
      Alert.alert("Upload Failed", msg);
    }
  };

  const onDelete = () => {
    if (!item) return;
    Alert.alert(
      "Delete Item",
      "This action cannot be undone. Are you sure you want to delete this item?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            removeItem(item.id, {
              onSuccess: (resp) => {
                if (resp.error) {
                  Alert.alert(
                    "Delete failed",
                    resp.message || "Unable to delete",
                  );
                  return;
                }
                router.replace("/items");
              },
              onError: (e) =>
                Alert.alert(
                  "Delete failed",
                  e instanceof Error ? e.message : "Unable to delete",
                ),
            });
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView
      className={`flex-1 ${theme} bg-background`}
      edges={["bottom"]}
    >
      <StackHeader title={name || "Item Details"} />

      {isLoading ? (
        <SkeletonLoader theme={theme} />
      ) : !item ? (
        <NotFoundState colors={colors} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        >
          {/* Hero Cover Image */}
          <Animated.View
            entering={FadeIn.duration(300)}
            className="h-52 w-full rounded-2xl overflow-hidden border border-border/30 bg-muted/30 mb-5 mt-2"
          >
            {coverUrl ? (
              <Image
                source={{ uri: coverUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Ionicons
                  name="image-outline"
                  size={40}
                  color={colors.mutedForeground}
                />
                <Text className="text-xs text-muted-foreground mt-2">
                  No cover image
                </Text>
              </View>
            )}
            {/* Status badge overlay */}
            <View className="absolute top-3 left-3">
              <View
                className={`flex-row items-center px-3 py-1.5 rounded-full ${currentStatus.bg} border ${currentStatus.border}`}
                style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              >
                <Ionicons
                  name={currentStatus.icon}
                  size={12}
                  color={currentStatus.color}
                />
                <Text
                  className="text-[10px] font-semibold ml-1.5"
                  style={{ color: currentStatus.color }}
                >
                  {currentStatus.label}
                </Text>
              </View>
            </View>
            {/* Change cover button */}
            <TouchableOpacity
              onPress={pickImages}
              className="absolute bottom-3 right-3 px-3 py-2 rounded-xl bg-black/50"
            >
              <View className="flex-row items-center">
                <Ionicons name="camera" size={14} color="#ffffff" />
                <Text className="text-[11px] font-medium text-white ml-1.5">
                  Change Cover
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* Title & Delete */}
          <Animated.View
            entering={FadeInDown.delay(100).springify()}
            className="flex-row items-center justify-between mb-5"
          >
            <View className="flex-1 mr-4">
              <Text
                className="text-2xl font-bold text-foreground"
                numberOfLines={2}
              >
                {name}
              </Text>
              <Text className="text-xs text-muted-foreground mt-1">
                {serial}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onDelete}
              disabled={deleting}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30"
            >
              <View className="flex-row items-center">
                <Ionicons name="trash-outline" size={14} color="#ef4444" />
                <Text className="text-[11px] font-semibold text-red-500 ml-1.5">
                  {deleting ? "Deleting..." : "Delete"}
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* Basic Information */}
          <SectionCard
            title="Basic Information"
            icon="cube-outline"
            iconColor="#6366f1"
            theme={theme}
            delay={150}
          >
            <PremiumInput
              label="Item Name"
              icon="text-outline"
              value={name}
              onChangeText={setName}
              placeholder="e.g., MacBook Pro 14"
              colors={colors}
              theme={theme}
            />
            <PremiumInput
              label="Serial Number"
              icon="barcode-outline"
              value={serial}
              onChangeText={(t) =>
                setSerial(t.replace(/\s+/g, "").toUpperCase().slice(0, 40))
              }
              placeholder="XXXX-YYYY-ZZZZ"
              colors={colors}
              theme={theme}
            />
          </SectionCard>

          {/* Classification */}
          <SectionCard
            title="Classification"
            icon="grid-outline"
            iconColor="#8b5cf6"
            theme={theme}
            delay={200}
          >
            <View className="mb-4">
              <View className="flex-row items-center mb-3">
                <Ionicons
                  name="folder-outline"
                  size={14}
                  color={colors.mutedForeground}
                />
                <Text className="text-xs font-medium text-muted-foreground ml-2 uppercase tracking-wide">
                  Category
                </Text>
              </View>
              <View className="flex-row flex-wrap">
                {CATEGORIES.map((c, index) => (
                  <CategoryChip
                    key={c}
                    category={c}
                    isSelected={category === c}
                    onPress={() => setCategory(c)}
                    index={index}
                  />
                ))}
              </View>
            </View>

            <View>
              <View className="flex-row items-center mb-3">
                <Ionicons
                  name="shield-outline"
                  size={14}
                  color={colors.mutedForeground}
                />
                <Text className="text-xs font-medium text-muted-foreground ml-2 uppercase tracking-wide">
                  Status
                </Text>
              </View>
              <View className="flex-row gap-2">
                {STATUSES.map((s, index) => (
                  <StatusSelectorCard
                    key={s}
                    status={s}
                    isSelected={status === s}
                    onPress={() => setStatus(s)}
                    index={index}
                    theme={theme}
                  />
                ))}
              </View>
            </View>
          </SectionCard>

          {/* Media */}
          <SectionCard
            title="Media"
            icon="images-outline"
            iconColor="#3b82f6"
            theme={theme}
            delay={250}
          >
            <ImageGallery
              images={images}
              onPickImages={pickImages}
              onRemoveImage={removeImage}
              onMakeCover={makeCover}
              theme={theme}
              colors={colors}
            />
          </SectionCard>

          {/* Description */}
          <SectionCard
            title="Description"
            icon="document-text-outline"
            iconColor="#10b981"
            theme={theme}
            delay={300}
          >
            <PremiumInput
              label="Additional Details"
              icon="create-outline"
              value={description}
              onChangeText={setDescription}
              placeholder="Add any helpful details for identification..."
              multiline
              colors={colors}
              theme={theme}
            />
          </SectionCard>

          {/* Save Button */}
          <Animated.View entering={FadeInUp.delay(350).springify()}>
            <Pressable
              onPress={onSave}
              disabled={saving || isLoading}
              className="overflow-hidden rounded-2xl"
            >
              <LinearGradient
                colors={
                  saving || isLoading
                    ? ["#4b5563", "#6b7280"]
                    : ["#6366f1", "#8b5cf6"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  height: 56,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 16,
                }}
              >
                {saving ? (
                  <>
                    <View className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    <Text className="text-white font-semibold text-base ml-3">
                      Saving...
                    </Text>
                  </>
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#ffffff"
                    />
                    <Text className="text-white font-semibold text-base ml-2">
                      Save Changes
                    </Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>
          </Animated.View>

          {/* Last Updated */}
          {item.updated_at && (
            <Animated.View
              entering={FadeIn.delay(400)}
              className="mt-4 items-center"
            >
              <Text className="text-[10px] text-muted-foreground">
                Last updated:{" "}
                {new Date(item.updated_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </Animated.View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default ItemDetailScreen;
