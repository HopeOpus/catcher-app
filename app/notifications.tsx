import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import StackHeader from "@/components/header.stack";
import { useThemedColors } from "@/hooks/useThemedColors";
import { resolveNotificationRoute } from "@/lib/notification-routing";
import { formatWalletDate } from "@/lib/wallet-ui";
import {
  useArchiveNotification,
  useGetNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationAsRead,
} from "@/services/api-hooks";
import type { AppNotificationRecord, AppNotificationStatus } from "@/types/mobile-api";

const FILTERS: { key: AppNotificationStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "read", label: "Read" },
  { key: "archived", label: "Archived" },
];

function getNotificationMeta(type: AppNotificationRecord["type"]) {
  switch (type) {
    case "PaymentReceived":
      return { icon: "card-outline", accent: "#10b981", category: "Payment" };
    case "PaymentFailed":
      return { icon: "alert-circle-outline", accent: "#ef4444", category: "Payment" };
    case "CoverageExpiring":
    case "GraceStarted":
    case "CreditsExpiringSoon":
      return { icon: "time-outline", accent: "#f59e0b", category: "Reminder" };
    case "PropertyArchived":
    case "PropertyRestored":
      return { icon: "shield-checkmark-outline", accent: "#0ea5e9", category: "Property" };
    case "StolenReportUpdated":
      return { icon: "warning-outline", accent: "#3b82f6", category: "Security" };
    case "ReferralSignupDetected":
    case "ReferralSuccessful":
      return { icon: "people-outline", accent: "#8b5cf6", category: "Referral" };
    case "ReferralMilestoneReached":
    case "AmbassadorBadgeEarned":
      return { icon: "ribbon-outline", accent: "#d946ef", category: "Referral" };
    case "CreditsReceived":
      return { icon: "download-outline", accent: "#10b981", category: "Wallet" };
    case "CreditsTransferred":
      return { icon: "paper-plane-outline", accent: "#f97316", category: "Wallet" };
    case "CreditsExpired":
      return { icon: "close-circle-outline", accent: "#ef4444", category: "Wallet" };
    default:
      return { icon: "notifications-outline", accent: "#64748b", category: "Activity" };
  }
}

function NotificationCard({
  notification,
  busy,
  onOpen,
  onArchive,
}: {
  notification: AppNotificationRecord;
  busy: boolean;
  onOpen: (notification: AppNotificationRecord) => void;
  onArchive: (notificationId: string) => void;
}) {
  const meta = getNotificationMeta(notification.type);

  return (
    <View className="mb-3 overflow-hidden rounded-3xl border border-border/30">
      <BlurView
        intensity={28}
        tint="default"
        style={{ padding: 18 }}
      >
        <View className="flex-row items-start">
          <View
            className="mr-3 h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${meta.accent}18` }}
          >
            <Ionicons
              name={meta.icon as keyof typeof Ionicons.glyphMap}
              size={22}
              color={meta.accent}
            />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center justify-between">
              <View className="flex-row flex-1 flex-wrap items-center gap-2 pr-3">
                <Text className="text-base font-semibold text-foreground">{notification.title}</Text>
                <View
                  className="rounded-full px-2.5 py-1"
                  style={{ backgroundColor: `${meta.accent}15` }}
                >
                  <Text className="text-[10px] font-semibold uppercase tracking-[1.2px]" style={{ color: meta.accent }}>
                    {meta.category}
                  </Text>
                </View>
                {notification.status === "unread" ? (
                  <View className="rounded-full bg-primary/15 px-2.5 py-1">
                    <Text className="text-[10px] font-semibold uppercase tracking-[1.2px] text-primary">
                      Unread
                    </Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                onPress={() => onArchive(notification.id)}
                disabled={busy || notification.status === "archived"}
                className={`rounded-full px-3 py-1.5 ${notification.status === "archived" ? "bg-muted/50" : "bg-muted/70"}`}
              >
                <Text className="text-[11px] font-semibold text-muted-foreground">
                  {notification.status === "archived" ? "Archived" : "Archive"}
                </Text>
              </Pressable>
            </View>

            <Text className="mt-3 text-sm leading-6 text-muted-foreground">
              {notification.message}
            </Text>

            <View className="mt-4 flex-row items-center justify-between">
              <View>
                <Text className="text-[11px] uppercase tracking-[1.2px] text-muted-foreground">
                  {formatWalletDate(notification.createdAt, true)}
                </Text>
                {notification.propertyName ? (
                  <Text className="mt-1 text-xs text-foreground/80">
                    {notification.propertyName}
                  </Text>
                ) : null}
              </View>

              <Pressable
                onPress={() => onOpen(notification)}
                disabled={busy}
                className="rounded-2xl bg-primary px-4 py-2.5"
              >
                <Text className="text-xs font-semibold text-primary-foreground">Open</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </BlurView>
    </View>
  );
}

export default function NotificationsScreen() {
  const { theme, colors } = useThemedColors();
  const [activeFilter, setActiveFilter] = useState<AppNotificationStatus | "all">("all");

  const notificationsQuery = useGetNotifications({ limit: 50, status: activeFilter });
  const markReadMutation = useMarkNotificationAsRead();
  const archiveMutation = useArchiveNotification();
  const markAllReadMutation = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data?.data ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const totalCount = notificationsQuery.data?.count ?? 0;

  const summaryTitle = useMemo(() => {
    if (activeFilter === "all") {
      return "Everything in one place";
    }

    return `${activeFilter.charAt(0).toUpperCase()}${activeFilter.slice(1)} activity`;
  }, [activeFilter]);

  const isBusy =
    markReadMutation.isPending || archiveMutation.isPending || markAllReadMutation.isPending;

  const onRefresh = async () => {
    await notificationsQuery.refetch();
  };

  const openNotification = async (notification: AppNotificationRecord) => {
    if (notification.status === "unread") {
      await markReadMutation.mutateAsync(notification.id).catch(() => null);
    }

    const route = resolveNotificationRoute(notification);
    if (route) {
      router.push(route as any);
    }
  };

  const archiveNotification = async (notificationId: string) => {
    await archiveMutation.mutateAsync(notificationId).catch(() => null);
  };

  const markAllAsRead = async () => {
    if (unreadCount <= 0) {
      return;
    }

    await markAllReadMutation.mutateAsync().catch(() => null);
  };

  const isInitialLoading = notificationsQuery.isLoading && notifications.length === 0;

  return (
    <SafeAreaView edges={["bottom"]} className={`${theme} flex-1 bg-background`}>
      <StackHeader title="Notifications" />

      {isInitialLoading ? (
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-4 text-sm text-muted-foreground">Loading your updates...</Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={notificationsQuery.isRefetching}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        >
          <View className="mt-3 overflow-hidden rounded-[28px] border border-border/30 bg-primary px-5 py-5">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-4">
                <Text className="text-xs font-semibold uppercase tracking-[1.6px] text-primary-foreground/75">
                  Notification Center
                </Text>
                <Text className="mt-2 text-2xl font-bold text-primary-foreground">
                  {summaryTitle}
                </Text>
                <Text className="mt-2 text-sm leading-6 text-primary-foreground/80">
                  Track referrals, wallet activity, payments, and security events without leaving the app flow.
                </Text>
              </View>

              <View className="h-14 w-14 items-center justify-center rounded-3xl bg-primary-foreground/15">
                <Ionicons name="notifications-outline" size={26} color="#ffffff" />
              </View>
            </View>

            <View className="mt-5 flex-row gap-3">
              <View className="flex-1 rounded-2xl bg-primary-foreground/12 px-4 py-3">
                <Text className="text-[11px] uppercase tracking-[1.3px] text-primary-foreground/70">
                  Total
                </Text>
                <Text className="mt-1 text-lg font-semibold text-primary-foreground">{totalCount}</Text>
              </View>
              <View className="flex-1 rounded-2xl bg-primary-foreground/12 px-4 py-3">
                <Text className="text-[11px] uppercase tracking-[1.3px] text-primary-foreground/70">
                  Unread
                </Text>
                <Text className="mt-1 text-lg font-semibold text-primary-foreground">{unreadCount}</Text>
              </View>
            </View>

            <Pressable
              onPress={markAllAsRead}
              disabled={isBusy || unreadCount <= 0}
              className={`mt-5 self-start rounded-2xl px-4 py-2.5 ${unreadCount > 0 ? "bg-primary-foreground" : "bg-primary-foreground/20"}`}
            >
              <Text className={`text-xs font-semibold ${unreadCount > 0 ? "text-primary" : "text-primary-foreground/60"}`}>
                Mark all as read
              </Text>
            </Pressable>
          </View>

          <View className="mt-6 flex-row flex-wrap gap-2">
            {FILTERS.map((filter) => {
              const active = activeFilter === filter.key;
              return (
                <Pressable
                  key={filter.key}
                  onPress={() => setActiveFilter(filter.key)}
                  className={`rounded-full px-4 py-2.5 ${active ? "bg-primary" : "bg-muted/60"}`}
                >
                  <Text className={`text-xs font-semibold ${active ? "text-primary-foreground" : "text-muted-foreground"}`}>
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="mt-6">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  busy={isBusy}
                  onOpen={openNotification}
                  onArchive={archiveNotification}
                />
              ))
            ) : (
              <View className="overflow-hidden rounded-3xl border border-dashed border-border/40">
                <BlurView intensity={28} tint={theme === "dark" ? "dark" : "light"} style={{ padding: 28 }}>
                  <View className="items-center">
                    <View className="h-16 w-16 items-center justify-center rounded-3xl bg-muted/50">
                      <Ionicons name="mail-open-outline" size={28} color={colors.mutedForeground} />
                    </View>
                    <Text className="mt-4 text-lg font-semibold text-foreground">
                      Nothing here yet
                    </Text>
                    <Text className="mt-2 text-center text-sm leading-6 text-muted-foreground">
                      New referral milestones, wallet events, and payment updates will show up here as they happen.
                    </Text>
                  </View>
                </BlurView>
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
