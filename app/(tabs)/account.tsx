import React from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useClerk } from '@clerk/expo';
import {
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ChevronRight,
  CircleHelp,
  CreditCard,
  FileText,
  Gift,
  Info,
  LogOut,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react-native';
import { CatcherMark } from '@/components/brand/CatcherMark';
import { Avatar, Badge, ListGroup, ListRow, PageHeader, Screen, ScrollBody, Text } from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { useSession } from '@/contexts/session-context';
import { useGetNotifications, useGetSharedProfile } from '@/services/api-hooks';
import { openWebPage } from '@/lib/web-links';
import { useThemedColors } from '@/hooks/useThemedColors';
import { BUSINESS_ROLE_LABELS, BUSINESS_VERIFICATION_LABELS } from '@/types/mobile-api';

export default function AccountScreen() {
  const { colors } = useThemedColors();
  const clerk = useClerk();
  const { user } = useSession();
  const { active, context, isBusiness } = useActiveAccount();
  const profileQuery = useGetSharedProfile();
  const notifications = useGetNotifications({ limit: 1, status: 'all' });

  const profile = profileQuery.data?.data;
  const name = profile?.profile.name || context?.personal.name || user?.user_metadata?.display_name || 'Your account';
  const email = profile?.profile.email || context?.personal.email || user?.email || '';
  const unread = notifications.data?.unreadCount ?? 0;
  const businessCount = context?.businesses.length ?? 0;

  const signOut = () => {
    Alert.alert('Sign out of Catcher?', 'You can sign back in any time with your email and password.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await clerk.signOut();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScrollBody>
        <PageHeader title="Account" />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, view and edit your profile`}
          onPress={() => router.push('/profile')}
          className="mb-6 flex-row items-center rounded-2xl border border-border bg-card p-4 active:bg-muted"
          style={{ gap: 14 }}
        >
          <Avatar name={name} uri={profile?.profile.profileImageUrl ?? user?.image_url} size={56} />
          <View className="flex-1">
            <Text variant="heading" numberOfLines={1}>
              {name}
            </Text>
            <Text variant="footnote" tone="muted" numberOfLines={1} className="mt-0.5">
              {email}
            </Text>
            {profile && !profile.profileComplete ? (
              <Badge label="Finish your profile" tone="warning" className="mt-2" />
            ) : null}
          </View>
          <ChevronRight size={18} color={colors.mutedForeground} />
        </Pressable>

        {businessCount > 0 ? (
          <ListGroup title="Active account">
            <ListRow
              icon={isBusiness ? Building2 : ShieldCheck}
              title={isBusiness && active.kind === 'business' ? active.name : 'Personal account'}
              subtitle={
                isBusiness && active.kind === 'business'
                  ? `${BUSINESS_ROLE_LABELS[active.role] ?? active.role} · ${BUSINESS_VERIFICATION_LABELS[active.verificationStatus] ?? active.verificationStatus}`
                  : `${businessCount} ${businessCount === 1 ? 'business' : 'businesses'} available`
              }
              value="Switch"
              onPress={() => router.push('/business/switch')}
            />
          </ListGroup>
        ) : null}

        <ListGroup title="Plans & billing">
          <ListRow icon={CreditCard} title="Property plans" subtitle="Free, monthly and yearly coverage" onPress={() => router.push('/wallet/subscriptions')} />
          <ListRow icon={ReceiptText} title="Billing history" onPress={() => router.push('/wallet/receipts')} />
          <ListRow icon={Wallet} title="Catcher Wallet" subtitle="Credits, transfers and referral rewards" onPress={() => router.push('/wallet')} />
          <ListRow icon={Gift} title="Refer friends" onPress={() => router.push('/wallet/referrals')} />
        </ListGroup>

        <ListGroup title="Activity">
          <ListRow
            icon={Bell}
            title="Notifications"
            trailing={unread > 0 ? <Badge label={`${unread} new`} tone="destructive" /> : undefined}
            onPress={() => router.push('/notifications')}
          />
        </ListGroup>

        <ListGroup
          title="Business"
          footer={
            isBusiness
              ? 'Business profile and team management open on catchersecurities.com.'
              : 'Register a business to manage company assets with your team.'
          }
        >
          {isBusiness ? (
            <>
              <ListRow icon={Briefcase} title="Business profile" onPress={() => openWebPage('/dashboard/business')} />
              <ListRow icon={Users} title="Team" onPress={() => openWebPage('/dashboard/business/team')} />
            </>
          ) : (
            <ListRow icon={Building2} title="Register a business" onPress={() => openWebPage('/dashboard/business/register')} />
          )}
        </ListGroup>

        <ListGroup title="Help & legal">
          <ListRow icon={CircleHelp} title="Help & support" onPress={() => router.push('/help-support')} />
          <ListRow icon={BookOpen} title="How Catcher works" onPress={() => router.push('/info')} />
          <ListRow icon={FileText} title="Terms & policies" onPress={() => router.push('/legal')} />
          <ListRow icon={Info} title="About Catcher" onPress={() => router.push('/about')} />
        </ListGroup>

        <ListGroup>
          <ListRow icon={LogOut} iconTone="neutral" title="Sign out" showChevron={false} onPress={signOut} />
          <ListRow icon={Trash2} title="Delete account" destructive showChevron={false} onPress={() => router.push('/delete-account')} />
        </ListGroup>

        <View className="mt-2 items-center" style={{ gap: 8 }}>
          <CatcherMark size={24} color={colors.mutedForeground} />
          <Text variant="caption" tone="muted">
            Catcher {Constants.expoConfig?.version ?? ''}
          </Text>
        </View>
      </ScrollBody>
    </Screen>
  );
}
