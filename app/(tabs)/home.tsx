import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  CreditCard,
  Plus,
  ReceiptText,
  Search,
  ShieldAlert,
  Siren,
} from 'lucide-react-native';
import { AccountChip } from '@/components/account/AccountChip';
import { PropertyThumb } from '@/components/property/PropertyThumb';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  ListGroup,
  ListRow,
  Screen,
  ScrollBody,
  SectionHeader,
  Skeleton,
  Text,
} from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { useSession } from '@/contexts/session-context';
import {
  useGetItemsAnalytics,
  useGetNotifications,
  useGetPropertyCoverages,
  useGetStolenReports,
} from '@/services/api-hooks';
import { formatDate } from '@/lib/utils';
import { REGISTRY_STATUS } from '@/lib/status-ui';
import type { PropertyCoverageListItemRecord } from '@/types/mobile-api';

type Alert = {
  key: string;
  tone: 'destructive' | 'warning' | 'info';
  title: string;
  message: string;
  action: string;
  onPress: () => void;
};

function Stat({ label, value, loading, tone }: { label: string; value: number; loading: boolean; tone?: 'destructive' }) {
  return (
    <View className="flex-1 px-3 py-3.5">
      {loading ? (
        <Skeleton width={36} height={28} />
      ) : (
        <Text
          variant="metric"
          tone={tone === 'destructive' && value > 0 ? 'destructive' : 'default'}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {value}
        </Text>
      )}
      <Text variant="caption" tone="muted" className="mt-1" numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function pickRenewalAttention(coverages: PropertyCoverageListItemRecord[]) {
  return coverages
    .filter((coverage) => (coverage.status === 'active' || coverage.status === 'grace') && coverage.expiresAt)
    .sort((a, b) => new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime())[0];
}

export default function HomeScreen() {
  const { user } = useSession();
  const { isBusiness, context } = useActiveAccount();

  const analytics = useGetItemsAnalytics();
  const reports = useGetStolenReports();
  const coverages = useGetPropertyCoverages({ limit: 100 });
  const notifications = useGetNotifications({ limit: 1, status: 'all' });

  const data = analytics.data?.data;
  const loading = analytics.isLoading;
  const totals = data?.totals ?? { total: 0, safe: 0, stolen: 0, unknown: 0 };
  const coverageList = useMemo(() => coverages.data?.data ?? [], [coverages.data]);
  const openReports = (reports.data?.data ?? []).filter((report) => report.status !== 'Resolved').length;
  const activePlans = coverageList.filter((c) => c.status === 'active' || c.status === 'grace').length;
  const hasUsedFreePlan = isBusiness || coverageList.some((c) => c.planCode === 'free');
  const unread = notifications.data?.unreadCount ?? 0;

  const firstName =
    (context?.personal.name || user?.user_metadata?.display_name || user?.user_metadata?.full_name || '').split(' ')[0];

  const alerts = useMemo<Alert[]>(() => {
    const list: Alert[] = [];
    if (openReports > 0) {
      list.push({
        key: 'reports',
        tone: 'destructive',
        title: `${openReports} open stolen ${openReports === 1 ? 'report' : 'reports'}`,
        message: 'You still have active theft cases that may need follow-up information or tracking.',
        action: 'Review reports',
        onPress: () => router.push('/(tabs)/reports'),
      });
    }
    const renewal = pickRenewalAttention(coverageList);
    if (renewal) {
      list.push(
        renewal.status === 'grace'
          ? {
              key: 'renewal',
              tone: 'warning',
              title: `${renewal.propertyName} is in its grace window`,
              message: `Renew before ${formatDate(renewal.graceEndsAt)} to keep the property live on Catcher.`,
              action: 'Manage property plan',
              onPress: () => router.push(`/items/coverage/${renewal.id}`),
            }
          : {
              key: 'renewal',
              tone: 'warning',
              title: `${renewal.propertyName} is due for renewal soon`,
              message: `Coverage is active through ${formatDate(renewal.expiresAt)}. Renew early to extend from that date.`,
              action: 'Review plan',
              onPress: () => router.push(`/items/coverage/${renewal.id}`),
            }
      );
    }
    return list;
  }, [openReports, coverageList]);

  const refetchAll = () => {
    analytics.refetch();
    reports.refetch();
    coverages.refetch();
    notifications.refetch();
  };

  const recent = data?.recent_items ?? [];

  return (
    <Screen>
      <ScrollBody refreshing={analytics.isRefetching} onRefresh={refetchAll} bottomInset={24}>
        <View className="mb-5 mt-2 flex-row items-center justify-between">
          <AccountChip />
          <IconButton
            icon={Bell}
            label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
            badge={unread > 0}
            onPress={() => router.push('/notifications')}
          />
        </View>

        <Text variant="largeTitle" accessibilityRole="header">
          {isBusiness ? 'Business dashboard' : firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        </Text>
        <Text variant="callout" tone="muted" className="mt-1.5">
          {isBusiness
            ? 'Assets, plans and theft activity for this business.'
            : 'Your properties, protection plans and theft activity.'}
        </Text>

        {analytics.data?.error ? (
          <ErrorState className="mt-5" title="Couldn't load your dashboard" onRetry={refetchAll} />
        ) : null}

        <Card padded={false} className="mt-5">
          <View className="flex-row">
            <Stat label={isBusiness ? 'Business assets' : 'Registered'} value={totals.total} loading={loading} />
            <View className="w-px bg-border" />
            <Stat label="Active" value={totals.safe} loading={loading} />
          </View>
          <View className="h-px bg-border" />
          <View className="flex-row">
            <Stat label="Open reports" value={openReports} loading={reports.isLoading} tone="destructive" />
            <View className="w-px bg-border" />
            <Stat label="Active plans" value={activePlans} loading={coverages.isLoading} />
          </View>
        </Card>

        <View className="mt-4">
          <Button label="Register a property" icon={Plus} size="lg" fullWidth onPress={() => router.push('/register')} />
        </View>

        {!coverages.isLoading && !isBusiness ? (
          <Banner
            className="mt-4"
            tone={hasUsedFreePlan ? 'warning' : 'success'}
            title={hasUsedFreePlan ? 'Free upload used' : 'Free upload available'}
            message={
              hasUsedFreePlan
                ? 'New property uploads now need the Monthly or Yearly plan.'
                : 'Your account has one free property upload. Use it on your next registration.'
            }
            actionLabel={hasUsedFreePlan ? 'Review plans' : 'Use free upload'}
            onAction={() => router.push(hasUsedFreePlan ? '/wallet/subscriptions' : '/register')}
          />
        ) : null}

        {alerts.length > 0 ? (
          <>
            <SectionHeader title="Needs attention" />
            <View style={{ gap: 10 }}>
              {alerts.map((alert) => (
                <Banner
                  key={alert.key}
                  tone={alert.tone}
                  title={alert.title}
                  message={alert.message}
                  actionLabel={alert.action}
                  onAction={alert.onPress}
                />
              ))}
            </View>
          </>
        ) : null}

        <SectionHeader
          title={isBusiness ? 'Recent assets' : 'Recent properties'}
          action={
            recent.length > 0 ? (
              <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/(tabs)/properties')}>
                <Text variant="callout" tone="brand" className="font-semibold">
                  See all
                </Text>
              </Pressable>
            ) : null
          }
        />
        {loading ? (
          <Card padded={false}>
            {[0, 1, 2].map((index) => (
              <View key={index} className="flex-row items-center px-4 py-3" style={{ gap: 12 }}>
                <Skeleton width={44} height={44} radius={12} />
                <View className="flex-1" style={{ gap: 6 }}>
                  <Skeleton width="60%" height={14} />
                  <Skeleton width="40%" height={12} />
                </View>
              </View>
            ))}
          </Card>
        ) : recent.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No properties yet"
            message="Register your first property to start tracking ownership and theft protection."
            actionLabel="Register a property"
            actionIcon={Plus}
            onAction={() => router.push('/register')}
          />
        ) : (
          <ListGroup className="mb-0">
            {recent.map((item) => {
              const status = REGISTRY_STATUS[item.status];
              return (
                <ListRow
                  key={item.id}
                  leading={<PropertyThumb uri={item.image_url} type={item.category} size={44} />}
                  title={item.name}
                  subtitle={`${item.category ?? 'Property'} · ${item.serial_number}`}
                  trailing={
                    <Badge
                      label={item.status === 'safe' ? 'Active' : item.status === 'stolen' ? 'Stolen' : 'Flagged'}
                      tone={status.tone}
                    />
                  }
                  onPress={() => router.push(`/items/${item.id}`)}
                />
              );
            })}
          </ListGroup>
        )}

        <SectionHeader title="Shortcuts" />
        <ListGroup className="mb-2">
          <ListRow
            icon={Search}
            title="Search the registry"
            subtitle="Check a serial number before you buy"
            onPress={() => router.push('/(tabs)/registry')}
          />
          <ListRow
            icon={Siren}
            iconTone="destructive"
            title="Report a stolen item"
            subtitle="Flag it so buyers are warned"
            onPress={() => router.push('/reports/new')}
          />
          <ListRow icon={CreditCard} title="Property plans" onPress={() => router.push('/wallet/subscriptions')} />
          <ListRow icon={ReceiptText} title="Billing history" onPress={() => router.push('/wallet/receipts')} />
        </ListGroup>

        <View className="mt-4 items-center">
          <Text variant="caption" tone="muted">
            {data?.last_updated_at ? `Last updated ${formatDate(data.last_updated_at)}` : ' '}
          </Text>
        </View>
      </ScrollBody>
    </Screen>
  );
}
