import { useThemedColors } from "@/hooks/useThemedColors";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { RegistrySearchPayload } from "@/services/api";
import { useSearchRegistry } from "@/services/api-hooks";
import { Enums, Tables } from "@/types/supabase";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MIN_QUERY_LENGTH = 3;
const LIMIT = 20;

type ItemRow = Tables<"items"> & {
  owner_avatar_url?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  registrar_name?: string | null;
  registrar_nin?: string | null;
  registrar_email?: string | null;
  registrar_phone?: string | null;
};

type FilterStatus = "all" | Enums<"item_status">;

const STATUS_FILTERS: {
  label: string;
  value: FilterStatus;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
}[] = [
  {
    label: "All Items",
    value: "all",
    icon: "layers-outline",
    color: "#6366f1",
    bgColor: "rgba(99, 102, 241, 0.1)",
  },
  {
    label: "Safe",
    value: "safe",
    icon: "shield-checkmark",
    color: "#10b981",
    bgColor: "rgba(16, 185, 129, 0.1)",
  },
  {
    label: "Stolen",
    value: "stolen",
    icon: "warning",
    color: "#ef4444",
    bgColor: "rgba(239, 68, 68, 0.1)",
  },
  {
    label: "Unknown",
    value: "unknown",
    icon: "help-circle",
    color: "#f59e0b",
    bgColor: "rgba(245, 158, 11, 0.1)",
  },
];

const QUICK_SEARCHES = [
  { label: "iPhone", icon: "phone-portrait-outline" },
  { label: "MacBook", icon: "laptop-outline" },
  { label: "Vehicle", icon: "car-outline" },
  { label: "Document", icon: "document-outline" },
];

// Animated Search Icon Component
const AnimatedSearchIcon = ({ isSearching }: { isSearching: boolean }) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isSearching) {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1000 }),
        -1,
        false,
      );
    } else {
      rotation.value = withTiming(0, { duration: 300 });
    }
  }, [isSearching]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Ionicons
        name={isSearching ? "sync" : "search"}
        size={20}
        color="#6366f1"
      />
    </Animated.View>
  );
};

// Status Badge Component
const StatusBadge = ({
  status,
  size = "normal",
}: {
  status: Enums<"item_status"> | null;
  size?: "small" | "normal";
}) => {
  const config = {
    safe: {
      label: "VERIFIED SAFE",
      icon: "shield-checkmark",
      color: "#10b981",
      bg: "rgba(16, 185, 129, 0.1)",
    },
    stolen: {
      label: "REPORTED STOLEN",
      icon: "warning",
      color: "#ef4444",
      bg: "rgba(239, 68, 68, 0.1)",
    },
    unknown: {
      label: "UNVERIFIED",
      icon: "help-circle",
      color: "#f59e0b",
      bg: "rgba(245, 158, 11, 0.1)",
    },
  };

  const s = status || "unknown";
  const { label, icon, color, bg } = config[s];
  const isSmall = size === "small";

  return (
    <View
      style={{ backgroundColor: bg, borderColor: color }}
      className={`flex-row items-center rounded-full border ${isSmall ? "px-2 py-0.5" : "px-3 py-1.5"}`}
    >
      <Ionicons name={icon as any} size={isSmall ? 10 : 12} color={color} />
      <Text
        style={{ color }}
        className={`font-semibold ml-1 ${isSmall ? "text-[8px]" : "text-[10px]"} tracking-wider`}
      >
        {isSmall ? s.toUpperCase() : label}
      </Text>
    </View>
  );
};

// Image Gallery Modal
const ImageGalleryModal = ({
  visible,
  images,
  onClose,
  initialIndex = 0,
}: {
  visible: boolean;
  images: string[];
  onClose: () => void;
  initialIndex?: number;
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const { theme, colors } = useThemedColors();

  if (!visible || images.length === 0) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/95">
        <SafeAreaView className="flex-1">
          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-3">
            <Text className="text-white/70 text-sm">
              {currentIndex + 1} / {images.length}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Image */}
          <View className="flex-1 items-center justify-center px-4">
            <Image
              source={{ uri: images[currentIndex] }}
              style={{ width: SCREEN_WIDTH - 32, height: SCREEN_WIDTH - 32 }}
              className="rounded-3xl"
              contentFit="contain"
            />
          </View>

          {/* Thumbnails */}
          {images.length > 1 && (
            <View className="flex-row justify-center gap-2 py-4">
              {images.map((img, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setCurrentIndex(idx)}
                  className={`rounded-xl overflow-hidden border-2 ${
                    idx === currentIndex ? "border-white" : "border-transparent"
                  }`}
                >
                  <Image
                    source={{ uri: img }}
                    style={{ width: 56, height: 56 }}
                    contentFit="cover"
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// Emergency Contact Card Component - Shows next of kin info
const EmergencyContactCard = ({
  item,
  colors,
  theme,
  onCall,
}: {
  item: ItemRow;
  colors: any;
  theme: string;
  onCall: (phone: string) => void;
}) => {
  const hasNextOfKin = !!(item.next_of_kin_name || item.next_of_kin_phone);

  if (!hasNextOfKin) return null;

  return (
    <View className="mx-4 mb-4">
      <View className="rounded-3xl overflow-hidden border border-amber-500/20">
        <View className="px-5 py-4 bg-amber-500/5">
          <View className="flex-row items-center mb-3">
            <LinearGradient
              colors={["#f59e0b", "#d97706"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="people" size={14} color="#fff" />
            </LinearGradient>
            <Text className="text-[11px] uppercase tracking-[2px] text-amber-600 font-semibold ml-2">
              Emergency Contact
            </Text>
          </View>

          <View className="bg-background/60 rounded-2xl p-4">
            {item.next_of_kin_name && (
              <View className="flex-row items-center mb-2">
                <View className="w-8 h-8 rounded-full bg-amber-500/10 items-center justify-center mr-3">
                  <Ionicons name="person-outline" size={16} color="#f59e0b" />
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Name
                  </Text>
                  <Text className="text-[14px] font-medium text-foreground">
                    {item.next_of_kin_name}
                  </Text>
                </View>
              </View>
            )}
            {item.next_of_kin_phone && (
              <TouchableOpacity
                onPress={() => onCall(item.next_of_kin_phone!)}
                className="flex-row items-center"
              >
                <View className="w-8 h-8 rounded-full bg-amber-500/10 items-center justify-center mr-3">
                  <Ionicons name="call-outline" size={16} color="#f59e0b" />
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Phone
                  </Text>
                  <Text className="text-[14px] font-medium text-primary">
                    {item.next_of_kin_phone}
                  </Text>
                </View>
                <View className="bg-amber-500/10 px-3 py-1.5 rounded-full">
                  <Text className="text-[10px] text-amber-600 font-semibold">
                    TAP TO CALL
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );
};

// Registrar Card Component - Shows info about who registered the item
const RegistrarCard = ({
  item,
  colors,
  theme,
  onCall,
  onEmail,
}: {
  item: ItemRow;
  colors: any;
  theme: string;
  onCall: (phone: string) => void;
  onEmail: (email: string) => void;
}) => {
  const hasRegistrar = !!(
    item.registrar_name ||
    item.registrar_nin ||
    item.registrar_email ||
    item.registrar_phone
  );

  if (!hasRegistrar) return null;

  // Mask NIN for privacy (show first 3 and last 2 digits)
  const maskedNin = item.registrar_nin
    ? `${item.registrar_nin.slice(0, 3)}****${item.registrar_nin.slice(-2)}`
    : null;

  // Use registrar's actual contact info from auth.users
  const registrarPhone = item.registrar_phone;
  const registrarEmail = item.registrar_email;
  const hasContact = !!(registrarPhone || registrarEmail);

  return (
    <View className="mx-4 mb-4">
      <View className="rounded-3xl overflow-hidden border border-border/20">
        <LinearGradient
          colors={
            theme === "dark"
              ? ["rgba(16, 185, 129, 0.12)", "rgba(5, 150, 105, 0.06)"]
              : ["rgba(16, 185, 129, 0.08)", "rgba(5, 150, 105, 0.04)"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 20 }}
        >
          {/* Header */}
          <View className="flex-row items-center mb-4">
            <LinearGradient
              colors={["#10b981", "#059669"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="shield-checkmark" size={14} color="#fff" />
            </LinearGradient>
            <Text className="text-[11px] uppercase tracking-[2px] text-emerald-600 font-semibold ml-2">
              Original Registrar
            </Text>
          </View>

          {/* Registrar Info */}
          <View className="bg-background/60 rounded-2xl p-4">
            <View className="flex-row items-center mb-3">
              {/* Avatar */}
              <View className="mr-4">
                {item.owner_avatar_url ? (
                  <Image
                    source={{ uri: item.owner_avatar_url }}
                    style={{ width: 56, height: 56 }}
                    className="rounded-2xl"
                    contentFit="cover"
                  />
                ) : (
                  <LinearGradient
                    colors={["#10b981", "#059669"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 14,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text className="text-white text-lg font-bold">
                      {(item.registrar_name || "R")[0].toUpperCase()}
                    </Text>
                  </LinearGradient>
                )}
              </View>

              {/* Details */}
              <View className="flex-1">
                {item.registrar_name && (
                  <Text className="text-[16px] font-bold text-foreground mb-1">
                    {item.registrar_name}
                  </Text>
                )}
                {maskedNin && (
                  <View className="flex-row items-center">
                    <Ionicons name="card-outline" size={12} color="#10b981" />
                    <Text className="text-[12px] text-emerald-600 ml-1.5 font-mono">
                      {maskedNin}
                    </Text>
                    <View className="bg-emerald-500/20 px-1.5 py-0.5 rounded ml-2">
                      <Text className="text-[8px] text-emerald-600 font-bold">
                        NIN VERIFIED
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Contact Info */}
            {registrarEmail && (
              <View className="flex-row items-center mb-2">
                <View className="w-7 h-7 rounded-full bg-emerald-500/10 items-center justify-center mr-2">
                  <Ionicons name="mail-outline" size={14} color="#10b981" />
                </View>
                <Text
                  className="text-[12px] text-muted-foreground flex-1"
                  numberOfLines={1}
                >
                  {registrarEmail}
                </Text>
              </View>
            )}
            {registrarPhone && (
              <View className="flex-row items-center">
                <View className="w-7 h-7 rounded-full bg-emerald-500/10 items-center justify-center mr-2">
                  <Ionicons name="call-outline" size={14} color="#10b981" />
                </View>
                <Text className="text-[12px] text-muted-foreground flex-1">
                  {registrarPhone}
                </Text>
              </View>
            )}
          </View>

          {/* Contact Actions */}
          {hasContact && (
            <View className="flex-row gap-3 mt-4">
              {registrarPhone && (
                <TouchableOpacity
                  onPress={() => onCall(registrarPhone)}
                  className="flex-1 flex-row items-center justify-center bg-emerald-500 rounded-2xl py-3"
                  activeOpacity={0.8}
                >
                  <Ionicons name="call" size={18} color="#fff" />
                  <Text className="text-white font-semibold ml-2">Call</Text>
                </TouchableOpacity>
              )}
              {registrarEmail && (
                <TouchableOpacity
                  onPress={() => onEmail(registrarEmail)}
                  className="flex-1 flex-row items-center justify-center bg-emerald-600 rounded-2xl py-3"
                  activeOpacity={0.8}
                >
                  <Ionicons name="mail" size={18} color="#fff" />
                  <Text className="text-white font-semibold ml-2">Email</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Trust Indicator */}
          <View className="flex-row items-center mt-4 pt-3 border-t border-emerald-500/20">
            <Ionicons name="checkmark-circle" size={14} color="#10b981" />
            <Text className="text-[11px] text-emerald-600 ml-2">
              This item was registered by a verified Catcher user
            </Text>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
};

const SearchScreen = () => {
  const { theme, colors } = useThemedColors();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [showGallery, setShowGallery] = useState(false);

  const {
    mutate: triggerSearch,
    data: searchResponse,
    isPending,
    error: requestError,
  } = useSearchRegistry();

  const trimmedQuery = query.trim();
  const canSearch = trimmedQuery.replace(/\s+/g, "").length >= MIN_QUERY_LENGTH;

  // Local accumulated results for pagination
  const [items, setItems] = useState<ItemRow[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const totalMatches = totalCount || items.length;

  const statusBreakdown = useMemo(
    () =>
      items.reduce(
        (acc, item) => {
          const key = item.status ?? "unknown";
          acc[key] = (acc[key] ?? 0) + 1;
          return acc;
        },
        { safe: 0, stolen: 0, unknown: 0 } as Record<
          Enums<"item_status">,
          number
        >,
      ),
    [items],
  );

  const derivedCategories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.category) {
        set.add(item.category);
      }
    });
    return Array.from(set).slice(0, 8);
  }, [items]);

  const errorMessage = useMemo(() => {
    if (requestError && (requestError as Error).message) {
      return (requestError as Error).message;
    }
    const err = searchResponse?.error;
    if (!err) return "";
    if (typeof err === "string") return err;
    if (Array.isArray(err)) {
      return err
        .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
        .join(", ");
    }
    if (typeof err === "object") {
      const { message, detail, details } = err as {
        message?: string;
        detail?: string;
        details?: unknown;
      };
      return (
        message ||
        detail ||
        (details ? JSON.stringify(details) : "Request failed")
      );
    }
    return "Unable to complete search. Please try again.";
  }, [requestError, searchResponse]);

  const emptyState = submitted && !isPending && !items.length && !errorMessage;

  const formatDate = useCallback((iso?: string | null) => {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, []);

  const formatRelativeTime = useCallback((iso?: string | null) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  }, []);

  const performSearch = useCallback(
    (
      override?: Partial<RegistrySearchPayload> & {
        status?: FilterStatus;
        category?: string | null;
      },
    ) => {
      const nextQuery = (override?.query ?? trimmedQuery).trim();
      if (!nextQuery) return;

      const normalizedNext = nextQuery.replace(/\s+/g, "");
      if (normalizedNext.length < MIN_QUERY_LENGTH) return;

      const resolvedStatus = override?.status ?? statusFilter;
      const resolvedCategory =
        override && "category" in override ? override.category : categoryFilter;

      const isLoadMore =
        typeof override?.offset === "number" && override.offset > 0;
      const offsetToUse = override?.offset ?? 0;

      const payload: RegistrySearchPayload = {
        query: nextQuery,
        limit: override?.limit ?? LIMIT,
        offset: offsetToUse,
      };

      if (resolvedStatus && resolvedStatus !== "all") {
        payload.status = resolvedStatus as Enums<"item_status">;
      }
      if (resolvedCategory) {
        payload.category = resolvedCategory;
      }

      if (!isLoadMore) {
        setItems([]);
        setTotalCount(0);
        setNextOffset(null);
      }

      triggerSearch(payload, {
        onSuccess: (resp) => {
          const newList =
            (Array.isArray(resp?.data) ? (resp.data as ItemRow[]) : []) || [];
          const nextVal = resp?.next;
          const countVal =
            resp?.count ?? (isLoadMore ? totalCount : newList.length);
          const parsedNext =
            typeof nextVal === "number"
              ? nextVal
              : typeof nextVal === "string"
                ? Number.isNaN(parseInt(nextVal, 10))
                  ? null
                  : parseInt(nextVal, 10)
                : null;

          setItems((prev) => {
            if (isLoadMore) {
              const map = new Map<string, ItemRow>();
              prev.forEach((p) => map.set(p.id, p));
              newList.forEach((n) => map.set(n.id, n));
              return Array.from(map.values());
            }
            return newList;
          });
          setTotalCount(countVal || 0);
          setNextOffset(parsedNext ?? null);
          if (!isLoadMore) {
            setSubmitted(nextQuery);
            setActiveQuery(nextQuery);
            setExpanded(null);
          }
          if (isRefreshing) setIsRefreshing(false);
        },
        onError: () => {
          if (isRefreshing) setIsRefreshing(false);
        },
      });
    },
    [
      trimmedQuery,
      statusFilter,
      categoryFilter,
      triggerSearch,
      totalCount,
      isRefreshing,
    ],
  );

  const handlePrimarySearch = useCallback(() => {
    if (!canSearch) return;
    Keyboard.dismiss();
    performSearch();
  }, [canSearch, performSearch]);

  const handleStatusFilter = useCallback(
    (value: FilterStatus) => {
      setStatusFilter(value);
      setShowFilters(false);
      if (!activeQuery) return;
      performSearch({ query: activeQuery, status: value as any, offset: 0 });
    },
    [activeQuery, performSearch],
  );

  const handleCategoryFilter = useCallback(
    (value: string | null) => {
      setCategoryFilter(value);
      if (!activeQuery) return;
      performSearch({ query: activeQuery, category: value as any, offset: 0 });
    },
    [activeQuery, performSearch],
  );

  const handleCall = useCallback((phone: string) => {
    Linking.openURL(`tel:${phone}`);
  }, []);

  const handleEmail = useCallback((email: string) => {
    Linking.openURL(`mailto:${email}`);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (isPending || nextOffset == null || !activeQuery) return;
    performSearch({ query: activeQuery, offset: nextOffset });
  }, [isPending, nextOffset, activeQuery, performSearch]);

  const onRefresh = useCallback(() => {
    if (!activeQuery) return;
    setIsRefreshing(true);
    performSearch({ query: activeQuery, offset: 0 });
  }, [activeQuery, performSearch]);

  const openGallery = useCallback((images: string[]) => {
    setGalleryImages(images);
    setShowGallery(true);
  }, []);

  // Render individual search result
  const renderResult = useCallback(
    ({ item, index }: { item: ItemRow; index: number }) => {
      const isOpen = expanded === item.id;
      const gallery: string[] = item.images?.length
        ? item.images.slice(0, 6)
        : item.image_url
          ? [item.image_url]
          : [];

      return (
        <Animated.View
          entering={FadeInDown.delay(index * 50)
            .springify()
            .damping(18)}
          layout={Layout.springify().damping(20)}
          className="mb-4"
        >
          <Pressable
            onPress={() =>
              setExpanded((prev) => (prev === item.id ? null : item.id))
            }
            className="rounded-3xl border border-border/30 bg-card overflow-hidden"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            {/* Card Header */}
            <View className="p-5">
              <View className="flex-row items-start">
                {/* Thumbnail */}
                {gallery.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => openGallery(gallery)}
                    className="mr-4"
                  >
                    <Image
                      source={{ uri: gallery[0] }}
                      style={{ width: 72, height: 72 }}
                      className="rounded-2xl"
                      contentFit="cover"
                    />
                    {gallery.length > 1 && (
                      <View className="absolute bottom-1 right-1 bg-black/70 px-1.5 py-0.5 rounded-md">
                        <Text className="text-white text-[9px] font-semibold">
                          +{gallery.length - 1}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View className="w-[72px] h-[72px] rounded-2xl bg-muted/30 items-center justify-center mr-4">
                    <Ionicons
                      name="cube-outline"
                      size={28}
                      color={colors.mutedForeground}
                    />
                  </View>
                )}

                {/* Info */}
                <View className="flex-1">
                  <Text
                    className="text-[15px] font-bold text-foreground mb-1"
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <View className="flex-row items-center mb-2">
                    <View className="bg-muted/40 px-2 py-1 rounded-md mr-2">
                      <Text className="text-[10px] text-muted-foreground font-mono tracking-wider">
                        {item.serial_number}
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row items-center flex-wrap gap-2">
                    <StatusBadge status={item.status} size="small" />
                    {item.category && (
                      <View className="bg-primary/10 px-2 py-0.5 rounded-full">
                        <Text className="text-[9px] text-primary font-medium">
                          {item.category}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Expand Button */}
                <TouchableOpacity
                  onPress={() =>
                    setExpanded((prev) => (prev === item.id ? null : item.id))
                  }
                  className={`w-10 h-10 rounded-2xl items-center justify-center ${
                    isOpen ? "bg-primary" : "bg-muted/30"
                  }`}
                >
                  <Ionicons
                    name={isOpen ? "chevron-up" : "chevron-down"}
                    size={20}
                    color={isOpen ? "#fff" : colors.mutedForeground}
                  />
                </TouchableOpacity>
              </View>

              {/* Quick Stats Bar */}
              <View className="flex-row items-center mt-4 pt-4 border-t border-border/20">
                <View className="flex-row items-center mr-4">
                  <Ionicons
                    name="calendar-outline"
                    size={12}
                    color={colors.mutedForeground}
                  />
                  <Text className="text-[11px] text-muted-foreground ml-1">
                    {formatRelativeTime(item.created_at)}
                  </Text>
                </View>
                {item.owner && (
                  <View className="flex-row items-center">
                    <Ionicons
                      name="person-outline"
                      size={12}
                      color={colors.mutedForeground}
                    />
                    <Text
                      className="text-[11px] text-muted-foreground ml-1"
                      numberOfLines={1}
                    >
                      {item.owner}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Expanded Content */}
            {isOpen && (
              <Animated.View entering={FadeIn.duration(200)}>
                {/* Status Banner */}
                <View
                  className="mx-4 mb-4 rounded-2xl p-4"
                  style={{
                    backgroundColor:
                      item.status === "safe"
                        ? "rgba(16, 185, 129, 0.1)"
                        : item.status === "stolen"
                          ? "rgba(239, 68, 68, 0.1)"
                          : "rgba(245, 158, 11, 0.1)",
                  }}
                >
                  <StatusBadge status={item.status} />
                  <Text className="text-[12px] text-foreground/70 mt-2 leading-5">
                    {item.status === "safe"
                      ? "This item has been verified and is registered as safe in the Catcher database."
                      : item.status === "stolen"
                        ? "Warning: This item has been reported as stolen. Exercise caution and verify ownership."
                        : "This item's status has not been verified. Proceed with caution."}
                  </Text>
                </View>

                {/* Description */}
                {item.description && (
                  <View className="mx-4 mb-4">
                    <Text className="text-[10px] uppercase tracking-[1.5px] text-muted-foreground mb-2">
                      Description
                    </Text>
                    <Text className="text-[13px] text-foreground/80 leading-5">
                      {item.description}
                    </Text>
                  </View>
                )}

                {/* Image Gallery */}
                {gallery.length > 0 && (
                  <View className="mb-4">
                    <Text className="text-[10px] uppercase tracking-[1.5px] text-muted-foreground mb-3 mx-4">
                      Item Photos ({gallery.length})
                    </Text>
                    <FlatList
                      horizontal
                      data={gallery}
                      keyExtractor={(img, idx) => `${img}-${idx}`}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ paddingHorizontal: 16 }}
                      renderItem={({ item: img, index: idx }) => (
                        <TouchableOpacity
                          onPress={() => openGallery(gallery)}
                          className="mr-3"
                        >
                          <Image
                            source={{ uri: img }}
                            style={{ width: 100, height: 100 }}
                            className="rounded-2xl"
                            contentFit="cover"
                          />
                        </TouchableOpacity>
                      )}
                    />
                  </View>
                )}

                {/* Registrar Card - Original post creator */}
                <RegistrarCard
                  item={item}
                  colors={colors}
                  theme={theme}
                  onCall={handleCall}
                  onEmail={handleEmail}
                />

                {/* Emergency Contact Card - Next of Kin */}
                <EmergencyContactCard
                  item={item}
                  colors={colors}
                  theme={theme}
                  onCall={handleCall}
                />

                {/* Metadata Footer */}
                <View className="mx-4 mb-4 rounded-2xl bg-muted/20 p-4">
                  <Text className="text-[10px] uppercase tracking-[1.5px] text-muted-foreground mb-3">
                    Registry Details
                  </Text>
                  <View className="flex-row flex-wrap gap-y-3">
                    <View className="w-1/2">
                      <Text className="text-[10px] text-muted-foreground mb-0.5">
                        Registered
                      </Text>
                      <Text className="text-[12px] text-foreground font-medium">
                        {formatDate(item.created_at)}
                      </Text>
                    </View>
                    <View className="w-1/2">
                      <Text className="text-[10px] text-muted-foreground mb-0.5">
                        Last Updated
                      </Text>
                      <Text className="text-[12px] text-foreground font-medium">
                        {formatDate(item.updated_at)}
                      </Text>
                    </View>
                    {item.category && (
                      <View className="w-1/2">
                        <Text className="text-[10px] text-muted-foreground mb-0.5">
                          Category
                        </Text>
                        <Text className="text-[12px] text-foreground font-medium">
                          {item.category}
                        </Text>
                      </View>
                    )}
                    <View className="w-1/2">
                      <Text className="text-[10px] text-muted-foreground mb-0.5">
                        Registry ID
                      </Text>
                      <Text className="text-[10px] text-foreground font-mono">
                        {item.id.slice(0, 12)}...
                      </Text>
                    </View>
                  </View>
                </View>
              </Animated.View>
            )}
          </Pressable>
        </Animated.View>
      );
    },
    [
      expanded,
      colors,
      theme,
      formatDate,
      formatRelativeTime,
      handleCall,
      handleEmail,
      openGallery,
    ],
  );

  // Empty State Component
  const EmptyState = () => (
    <Animated.View
      entering={FadeIn.delay(200)}
      className="items-center py-16 px-8"
    >
      <LinearGradient
        colors={["rgba(99, 102, 241, 0.1)", "rgba(139, 92, 246, 0.05)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 24,
        }}
      >
        <Ionicons name="search-outline" size={48} color={colors.primary} />
      </LinearGradient>
      <Text className="text-xl font-bold text-foreground mb-2">
        No Results Found
      </Text>
      <Text className="text-sm text-muted-foreground text-center leading-5 mb-6">
        We couldn`t find any items matching `{submitted}`. Try adjusting your
        search or filters.
      </Text>
      <View className="flex-row gap-3">
        <TouchableOpacity
          onPress={() => {
            setQuery("");
            setSubmitted("");
            setItems([]);
            inputRef.current?.focus();
          }}
          className="bg-primary px-6 py-3 rounded-2xl"
        >
          <Text className="text-primary-foreground font-semibold">
            New Search
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowFilters(true)}
          className="bg-muted/50 px-6 py-3 rounded-2xl"
        >
          <Text className="text-foreground font-semibold">Adjust Filters</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  // Error State Component
  const ErrorState = () => (
    <Animated.View
      entering={FadeIn}
      className="mx-4 rounded-3xl bg-destructive/10 border border-destructive/30 p-6"
    >
      <View className="flex-row items-start">
        <View className="w-12 h-12 rounded-2xl bg-destructive/20 items-center justify-center mr-4">
          <Ionicons name="alert-circle" size={24} color={colors.destructive} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-destructive mb-1">
            Search Failed
          </Text>
          <Text className="text-sm text-destructive/80 leading-5">
            {errorMessage}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => performSearch({ query: activeQuery, offset: 0 })}
        className="mt-4 bg-destructive/20 rounded-2xl py-3 items-center"
      >
        <Text className="text-destructive font-semibold">Try Again</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  // Loading Skeleton
  const LoadingSkeleton = () => (
    <View className="gap-4">
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          entering={FadeInDown.delay(i * 100)}
          className="rounded-3xl border border-border/20 bg-card p-5"
        >
          <View className="flex-row">
            <View className="w-[72px] h-[72px] rounded-2xl bg-muted/30 mr-4" />
            <View className="flex-1">
              <View className="h-5 bg-muted/30 rounded-lg w-3/4 mb-2" />
              <View className="h-4 bg-muted/20 rounded-lg w-1/2 mb-3" />
              <View className="h-6 bg-muted/20 rounded-full w-24" />
            </View>
          </View>
        </Animated.View>
      ))}
    </View>
  );

  // Filter Modal
  const FilterModal = () => (
    <Modal
      visible={showFilters}
      transparent
      animationType="slide"
      onRequestClose={() => setShowFilters(false)}
    >
      <Pressable
        className="flex-1 bg-black/50"
        onPress={() => setShowFilters(false)}
      >
        <View className="flex-1" />
        <Pressable onPress={() => {}}>
          <View
            className={`${theme} bg-background rounded-t-[32px] overflow-hidden`}
          >
            <SafeAreaView edges={["bottom"]}>
              {/* Handle */}
              <View className="items-center py-4">
                <View className="w-12 h-1 rounded-full bg-muted" />
              </View>

              {/* Header */}
              <View className="flex-row items-center justify-between px-6 pb-4">
                <Text className="text-xl font-bold text-foreground">
                  Filters
                </Text>
                <TouchableOpacity
                  onPress={() => setShowFilters(false)}
                  className="w-10 h-10 rounded-full bg-muted/30 items-center justify-center"
                >
                  <Ionicons name="close" size={20} color={colors.foreground} />
                </TouchableOpacity>
              </View>

              {/* Status Filters */}
              <View className="px-6 pb-6">
                <Text className="text-[11px] uppercase tracking-[2px] text-muted-foreground mb-4">
                  Status Filter
                </Text>
                <View className="gap-3">
                  {STATUS_FILTERS.map((filter) => {
                    const isActive = statusFilter === filter.value;
                    return (
                      <TouchableOpacity
                        key={filter.value}
                        onPress={() => handleStatusFilter(filter.value)}
                        className={`flex-row items-center p-4 rounded-2xl border ${
                          isActive
                            ? "border-primary bg-primary/10"
                            : "border-border/30 bg-card"
                        }`}
                      >
                        <View
                          style={{ backgroundColor: filter.bgColor }}
                          className="w-12 h-12 rounded-xl items-center justify-center mr-4"
                        >
                          <Ionicons
                            name={filter.icon}
                            size={24}
                            color={filter.color}
                          />
                        </View>
                        <View className="flex-1">
                          <Text
                            className={`font-semibold ${isActive ? "text-primary" : "text-foreground"}`}
                          >
                            {filter.label}
                          </Text>
                          {filter.value !== "all" && items.length > 0 && (
                            <Text className="text-[12px] text-muted-foreground mt-0.5">
                              {statusBreakdown[
                                filter.value as keyof typeof statusBreakdown
                              ] || 0}{" "}
                              items
                            </Text>
                          )}
                        </View>
                        {isActive && (
                          <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
                            <Ionicons name="checkmark" size={16} color="#fff" />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Category Filters */}
              {derivedCategories.length > 0 && (
                <View className="px-6 pb-8">
                  <Text className="text-[11px] uppercase tracking-[2px] text-muted-foreground mb-4">
                    Category
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    <TouchableOpacity
                      onPress={() => handleCategoryFilter(null)}
                      className={`px-4 py-2 rounded-full border ${
                        !categoryFilter
                          ? "border-primary bg-primary/10"
                          : "border-border/30 bg-card"
                      }`}
                    >
                      <Text
                        className={`text-sm ${!categoryFilter ? "text-primary font-semibold" : "text-foreground"}`}
                      >
                        All Categories
                      </Text>
                    </TouchableOpacity>
                    {derivedCategories.map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        onPress={() =>
                          handleCategoryFilter(
                            categoryFilter === cat ? null : cat,
                          )
                        }
                        className={`px-4 py-2 rounded-full border ${
                          categoryFilter === cat
                            ? "border-primary bg-primary/10"
                            : "border-border/30 bg-card"
                        }`}
                      >
                        <Text
                          className={`text-sm ${categoryFilter === cat ? "text-primary font-semibold" : "text-foreground"}`}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </SafeAreaView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderResult}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 100,
          }}
          onEndReachedThreshold={0.4}
          onEndReached={handleLoadMore}
          onScrollBeginDrag={Keyboard.dismiss}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <>
              {/* Hero Header */}
              <Animated.View
                entering={FadeInDown.springify().damping(20)}
                className="mb-6"
              >
                <LinearGradient
                  colors={
                    theme === "dark"
                      ? ["rgba(99, 102, 241, 0.15)", "rgba(139, 92, 246, 0.08)"]
                      : ["rgba(99, 102, 241, 0.12)", "rgba(139, 92, 246, 0.06)"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="rounded-[32px] overflow-hidden"
                  style={{ padding: 24 }}
                >
                  <View className="flex-row items-center mb-3">
                    <View className="w-10 h-10 rounded-2xl bg-primary/20 items-center justify-center mr-3">
                      <Ionicons
                        name="shield-checkmark"
                        size={20}
                        color={colors.primary}
                      />
                    </View>
                    <Text className="text-[11px] uppercase tracking-[3px] text-primary font-semibold">
                      Registry Search
                    </Text>
                  </View>
                  <Text className="text-2xl font-bold text-foreground mb-2">
                    Verify Before You Buy
                  </Text>
                  <Text className="text-[13px] text-muted-foreground leading-5">
                    Search the Catcher database to verify ownership and check if
                    an item has been reported stolen.
                  </Text>
                </LinearGradient>
              </Animated.View>

              {/* Search Input */}
              <Animated.View
                entering={FadeInDown.delay(100).springify().damping(20)}
                className="mb-4"
              >
                <View className="flex-row items-center gap-3">
                  <View className="flex-1 flex-row items-center bg-card border border-border/40 rounded-2xl px-4 py-1">
                    <AnimatedSearchIcon isSearching={isPending} />
                    <TextInput
                      ref={inputRef}
                      value={query}
                      onChangeText={(text) => setQuery(text.toUpperCase())}
                      placeholder="Search serial number, name..."
                      placeholderTextColor={colors.mutedForeground}
                      className="flex-1 py-3.5 px-3 text-[15px] text-foreground"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      returnKeyType="search"
                      onSubmitEditing={handlePrimarySearch}
                    />
                    {query.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setQuery("")}
                        className="w-8 h-8 items-center justify-center"
                      >
                        <Ionicons
                          name="close-circle"
                          size={20}
                          color={colors.mutedForeground}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={handlePrimarySearch}
                    disabled={!canSearch || isPending}
                    className={`h-14 px-6 rounded-2xl items-center justify-center ${
                      canSearch && !isPending ? "bg-primary" : "bg-muted/50"
                    }`}
                  >
                    {isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Ionicons
                        name="arrow-forward"
                        size={22}
                        color={canSearch ? "#fff" : colors.mutedForeground}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                {/* Character Count */}
                {query.length > 0 && query.length < MIN_QUERY_LENGTH && (
                  <Text className="text-[11px] text-muted-foreground mt-2 ml-1">
                    {MIN_QUERY_LENGTH - query.replace(/\s+/g, "").length} more
                    characters needed
                  </Text>
                )}
              </Animated.View>

              {/* Quick Search Chips */}
              {!submitted && (
                <Animated.View
                  entering={FadeInDown.delay(200).springify()}
                  className="mb-6"
                >
                  <Text className="text-[11px] uppercase tracking-[2px] text-muted-foreground mb-3">
                    Quick Search
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {QUICK_SEARCHES.map((item) => (
                      <TouchableOpacity
                        key={item.label}
                        onPress={() => {
                          setQuery(item.label.toUpperCase());
                          inputRef.current?.focus();
                        }}
                        className="flex-row items-center bg-card border border-border/30 rounded-2xl px-4 py-2.5"
                      >
                        <Ionicons
                          name={item.icon as any}
                          size={16}
                          color={colors.mutedForeground}
                        />
                        <Text className="text-[13px] text-foreground ml-2">
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </Animated.View>
              )}

              {/* Results Header */}
              {submitted && !isPending && items.length > 0 && (
                <Animated.View
                  entering={FadeIn}
                  className="flex-row items-center justify-between mb-4"
                >
                  <View>
                    <Text className="text-lg font-bold text-foreground">
                      {totalMatches} Result{totalMatches !== 1 ? "s" : ""}
                    </Text>
                    <Text className="text-[12px] text-muted-foreground">
                      for `{submitted}`
                      {statusFilter !== "all" && ` • ${statusFilter}`}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowFilters(true)}
                    className="flex-row items-center bg-card border border-border/30 rounded-2xl px-4 py-2.5"
                  >
                    <Ionicons
                      name="options-outline"
                      size={18}
                      color={colors.foreground}
                    />
                    <Text className="text-[13px] text-foreground ml-2 font-medium">
                      Filters
                    </Text>
                    {(statusFilter !== "all" || categoryFilter) && (
                      <View className="w-2 h-2 rounded-full bg-primary ml-2" />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* Loading State */}
              {isPending && !isRefreshing && <LoadingSkeleton />}

              {/* Error State */}
              {errorMessage && <ErrorState />}

              {/* Empty State */}
              {emptyState && <EmptyState />}
            </>
          }
          ListFooterComponent={
            items.length > 0 ? (
              <View className="items-center py-6">
                {isPending && !isRefreshing ? (
                  <View className="flex-row items-center">
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text className="text-[12px] text-muted-foreground ml-2">
                      Loading more...
                    </Text>
                  </View>
                ) : nextOffset == null ? (
                  <View className="items-center">
                    <View className="w-12 h-1 rounded-full bg-muted/30 mb-3" />
                    <Text className="text-[12px] text-muted-foreground">
                      End of results
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null
          }
        />

        {/* Filter Modal */}
        <FilterModal />

        {/* Image Gallery Modal */}
        <ImageGalleryModal
          visible={showGallery}
          images={galleryImages}
          onClose={() => setShowGallery(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default SearchScreen;
