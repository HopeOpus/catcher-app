import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Camera, CircleAlert, CreditCard, SearchCheck, ShieldAlert, ShieldCheck, Siren } from 'lucide-react-native';
import { useSession } from '@/contexts/session-context';
import { Badge, Button, Card, IconTile, ScrollBody, SectionHeader, Text } from '@/components/ui';
import { PROPERTY_PLAN_DEFINITIONS } from '@/lib/property-plans';
import { PROPERTY_GRACE_DAYS_LABEL } from '@/lib/plan-copy';
import { formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

const STEPS = [
  {
    icon: Camera,
    title: 'Register what you own',
    body: 'Add the item’s type, its exact serial number (IMEI, VIN or serial plate) and clear photos. That becomes your ownership record.',
  },
  {
    icon: SearchCheck,
    title: 'Buyers check before they buy',
    body: 'Anyone can search a serial number in the registry and see whether the item has been reported stolen.',
  },
  {
    icon: Siren,
    title: 'Report it if it’s stolen',
    body: 'File a stolen report and the item is flagged in the registry at once, which makes it harder to sell on.',
  },
] as const;

const STATUSES = [
  { icon: ShieldCheck, tone: 'success' as const, label: 'Active', body: 'Registered and in the owner’s possession. No theft report on file.' },
  { icon: CircleAlert, tone: 'warning' as const, label: 'Flagged', body: 'Something about the record needs checking. Ask the owner before buying.' },
  { icon: ShieldAlert, tone: 'destructive' as const, label: 'Stolen', body: 'The owner has reported it stolen. Don’t buy it — contact the owner or the police.' },
];

export default function HowItWorksScreen() {
  const { user } = useSession();
  const { colors } = useThemedColors();

  return (
    <ScrollBody>
      <Text variant="title" className="mt-2" accessibilityRole="header">
        A registry that makes stolen goods hard to sell
      </Text>
      <Text variant="callout" tone="muted" className="mt-2">
        Catcher keeps an ownership record for your valuables and lets buyers check any serial number before they pay.
      </Text>

      <View className="mt-6" style={{ gap: 18 }}>
        {STEPS.map((step) => (
          <View key={step.title} className="flex-row" style={{ gap: 14 }}>
            <IconTile icon={step.icon} size={40} />
            <View className="flex-1">
              <Text variant="subhead">{step.title}</Text>
              <Text variant="callout" tone="muted" className="mt-0.5">
                {step.body}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <SectionHeader title="What each status means" />
      <Card padded={false}>
        {STATUSES.map((status, index) => (
          <View key={status.label} className={index > 0 ? 'flex-row border-t border-border p-4' : 'flex-row p-4'} style={{ gap: 12 }}>
            <IconTile icon={status.icon} tone={status.tone} size={36} />
            <View className="flex-1">
              <Badge label={status.label} tone={status.tone} />
              <Text variant="callout" tone="muted" className="mt-1.5">
                {status.body}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <SectionHeader title="Pricing" />
      <Card padded={false}>
        {PROPERTY_PLAN_DEFINITIONS.map((plan, index) => (
          <View key={plan.code} className={index > 0 ? 'border-t border-border px-4 py-3.5' : 'px-4 py-3.5'}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center" style={{ gap: 8 }}>
                <Text variant="subhead">{plan.name}</Text>
                {plan.badge ? <Badge label={plan.badge} tone="brand" /> : null}
              </View>
              <Text variant="subhead" style={{ fontVariant: ['tabular-nums'] }}>
                {plan.priceNgnKobo ? formatNairaFromKobo(plan.priceNgnKobo) : 'Free'}
              </Text>
            </View>
            <Text variant="footnote" tone="muted" className="mt-1">
              {plan.description}
            </Text>
          </View>
        ))}
      </Card>
      <View className="mt-3 flex-row items-start" style={{ gap: 8 }}>
        <CreditCard size={15} color={colors.mutedForeground} style={{ marginTop: 2 }} />
        <Text variant="footnote" tone="muted" className="flex-1">
          Prices are per property. Paid plans include a {PROPERTY_GRACE_DAYS_LABEL} grace period. Business plans are priced
          separately.
        </Text>
      </View>

      {!user ? (
        <View className="mt-8" style={{ gap: 10 }}>
          <Button label="Create account" size="lg" fullWidth onPress={() => router.push('/auth/register')} />
          <Button label="Sign in" size="lg" variant="secondary" fullWidth onPress={() => router.push('/auth/login')} />
        </View>
      ) : null}
    </ScrollBody>
  );
}
