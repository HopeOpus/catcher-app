import React, { useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  Award,
  BellOff,
  Clock,
  CreditCard,
  Gift,
  Send,
  ShieldCheck,
  Siren,
  Wallet,
  XCircle,
  type LucideIcon,
} from 'lucide-react-native';
import { EmptyState, ErrorState, IconTile, SegmentedControl, Skeleton, Text, type IconTone } from '@/components/ui';
import {
  useArchiveNotification,
  useGetNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationAsRead,
} from '@/services/api-hooks';
import { resolveNotificationRoute } from '@/lib/notification-routing';
import { cn, formatRelative } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { AppNotificationRecord, AppNotificationType } from '@/types/mobile-api';

type Filter = 'all' | 'unread' | 'archived';

const TYPE_META: Partial<Record<AppNotificationType, { icon: LucideIcon; tone: IconTone }>> = {
  PaymentReceived: { icon: CreditCard, tone: 'success' },
  PaymentFailed: { icon: XCircle, tone: 'destructive' },
  CoverageExpiring: { icon: Clock, tone: 'warning' },
  GraceStarted: { icon: AlertTriangle, tone: 'warning' },
  PropertyArchived: { icon: AlertTriangle, tone: 'neutral' },
  PropertyRestored: { icon: ShieldCheck, tone: 'success' },
  StolenReportUpdated: { icon: Siren, tone: 'destructive' },
  ReferralSignupDetected: { icon: Gift, tone: 'brand' },
  ReferralSuccessful: { icon: Gift, tone: 'success' },
  ReferralMilestoneReached: { icon: Award, tone: 'brand' },
  AmbassadorBadgeEarned: { icon: Award, tone: 'brand' },
  CreditsReceived: { icon: Wallet, tone: 'success' },
  CreditsTransferred: { icon: Send, tone: 'brand' },
  CreditsExpiringSoon: { icon: Clock, tone: 'warning' },
  CreditsExpired: { icon: XCircle, tone: 'neutral' },
};

function NotificationRow({
  notification,
  onOpen,
  onArchive,
}: {
  notification: AppNotificationRecord;
  onOpen: () => void;
  onArchive: () => void;
}) {
  const meta = TYPE_META[notification.type] ?? { icon: Wallet, tone: 'neutral' as const };
  const unread = notification.status === 'unread';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unread ? 'Unread. ' : ''}${notification.title}. ${notification.message}`}
      accessibilityHint="Long press to archive"
      onPress={onOpen}
      onLongPress={notification.status !== 'archived' ? onArchive : undefined}
      className={cn('flex-row px-5 py-4 active:bg-muted', unread && 'bg-brand/5')}
      style={{ gap: 12 }}
    >
      <IconTile icon={meta.icon} tone={meta.tone} size={38} />
      <View className="flex-1">
        <View className="flex-row items-start justify-between" style={{ gap: 8 }}>
          <Text variant="callout" className={cn('flex-1', unread ? 'font-semibold' : 'font-medium')} numberOfLines={2}>
            {notification.title}
          </Text>
          <Text variant="caption" tone="muted">
            {formatRelative(notification.createdAt)}
          </Text>
        </View>
        <Text variant="footnote" tone="muted" className="mt-1" numberOfLines={3}>
          {notification.message}
        </Text>
      </View>
      {unread ? <View className="mt-1.5 h-2 w-2 rounded-full bg-brand" accessibilityElementsHidden /> : null}
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const { colors } = useThemedColors();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useGetNotifications({ limit: 50, status: filter });
  const markRead = useMarkNotificationAsRead();
  const archive = useArchiveNotification();
  const markAllRead = useMarkAllNotificationsRead();

  const items = query.data?.data ?? [];
  const unread = query.data?.unreadCount ?? 0;

  const open = async (notification: AppNotificationRecord) => {
    if (notification.status === 'unread') await markRead.mutateAsync(notification.id).catch(() => null);
    const route = resolveNotificationRoute(notification);
    if (route) router.push(route as any);
  };

  const confirmArchive = (notification: AppNotificationRecord) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert('Archive this notification?', notification.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Archive', onPress: () => archive.mutateAsync(notification.id).catch(() => null) },
    ]);
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen
        options={{
          headerRight: () =>
            unread > 0 ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                disabled={markAllRead.isPending}
                onPress={() => markAllRead.mutateAsync().catch(() => null)}
              >
                <Text variant="callout" tone="brand" className="font-semibold">
                  Mark all read
                </Text>
              </Pressable>
            ) : null,
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationRow notification={item} onOpen={() => open(item)} onArchive={() => confirmArchive(item)} />
        )}
        ItemSeparatorComponent={() => <View className="ml-[70px] h-px bg-border" />}
        ListHeaderComponent={
          <View className="px-5 pb-3 pt-2">
            <SegmentedControl<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'unread', label: unread > 0 ? `Unread (${unread})` : 'Unread' },
                { value: 'archived', label: 'Archived' },
              ]}
            />
            {items.length > 0 && filter !== 'archived' ? (
              <Text variant="caption" tone="muted" className="mt-2 text-center">
                Long-press a notification to archive it
              </Text>
            ) : null}
            {query.data?.error ? <ErrorState className="mt-4" title="Couldn't load notifications" onRetry={() => query.refetch()} /> : null}
          </View>
        }
        ListEmptyComponent={
          query.isLoading ? (
            <View className="px-5" style={{ gap: 14 }}>
              {[0, 1, 2, 3].map((index) => (
                <View key={index} className="flex-row" style={{ gap: 12 }}>
                  <Skeleton width={38} height={38} radius={10} />
                  <View className="flex-1" style={{ gap: 6 }}>
                    <Skeleton width="70%" height={14} />
                    <Skeleton width="90%" height={12} />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View className="px-5">
              <EmptyState
                icon={BellOff}
                title={filter === 'unread' ? "You're all caught up" : filter === 'archived' ? 'Nothing archived' : 'No notifications yet'}
                message={
                  filter === 'all'
                    ? 'Payments, plan reminders, report updates and credit activity show up here.'
                    : undefined
                }
              />
            </View>
          )
        }
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} tintColor={colors.brand} />}
      />
    </View>
  );
}
