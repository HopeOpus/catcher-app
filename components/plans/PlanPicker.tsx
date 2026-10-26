import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { PaystackSheet } from '@/components/payments/PaystackSheet';
import { Badge, Banner, Button, Text } from '@/components/ui';
import { useActiveAccount } from '@/contexts/account-context';
import { usePaystackCheckout } from '@/hooks/usePaystackCheckout';
import { useRenewPropertyCheckout } from '@/services/api-hooks';
import { getPropertyPlanDefinitions } from '@/lib/property-plans';
import { cn, formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type { PropertyPlanCode } from '@/types/mobile-api';

type Props = {
  propertyId: string;
  propertyName: string;
  /** The free plan is only offered for a property's first activation. */
  allowFree: boolean;
  onDone?: () => void;
};

export function PlanPicker({ propertyId, propertyName, allowFree, onDone }: Props) {
  const { colors } = useThemedColors();
  const { isBusiness } = useActiveAccount();
  const plans = getPropertyPlanDefinitions(isBusiness ? 'business' : 'personal').filter(
    (plan) => plan.code !== 'free' || allowFree
  );
  const [selected, setSelected] = useState<PropertyPlanCode>(plans.find((plan) => plan.code === 'yearly')?.code ?? plans[0].code);
  const [error, setError] = useState<string | null>(null);
  const renew = useRenewPropertyCheckout();
  const payment = usePaystackCheckout({
    onVerified: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setTimeout(() => {
        payment.sheetProps.onClose();
        onDone?.();
      }, 1200);
    },
  });

  const plan = plans.find((item) => item.code === selected) ?? plans[0];

  const start = async () => {
    setError(null);
    const result = await renew.mutateAsync({ property_id: propertyId, plan_code: selected });
    if (result.error || !result.data) {
      setError(result.message || "We couldn't start the checkout.");
      return;
    }
    if (result.data.mode === 'payment') {
      payment.open(result.data.authorizationUrl, result.data.reference);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Alert.alert('Plan active', `${propertyName} is now covered on the ${plan.name} plan.`, [{ text: 'Done', onPress: onDone }]);
  };

  return (
    <View>
      <View style={{ gap: 10 }}>
        {plans.map((item) => {
          const active = item.code === selected;
          return (
            <Pressable
              key={item.code}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${item.name}, ${item.priceNgnKobo ? formatNairaFromKobo(item.priceNgnKobo) : 'free'}`}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setSelected(item.code);
              }}
              className={cn('rounded-2xl border bg-card p-4', active ? 'border-brand' : 'border-border')}
              style={{ borderWidth: active ? 2 : 1 }}
            >
              <View className="flex-row items-center" style={{ gap: 12 }}>
                <View className={cn('h-6 w-6 items-center justify-center rounded-full border', active ? 'border-brand bg-brand' : 'border-input')}>
                  {active ? <Check size={14} color={colors.brandForeground} strokeWidth={3} /> : null}
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center" style={{ gap: 8 }}>
                    <Text variant="subhead">{item.name}</Text>
                    {item.badge ? <Badge label={item.badge} tone="brand" /> : null}
                  </View>
                </View>
                <View className="items-end">
                  <Text variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
                    {item.priceNgnKobo ? formatNairaFromKobo(item.priceNgnKobo) : 'Free'}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {item.durationDays ? `${item.durationDays} days` : 'One-time'}
                  </Text>
                </View>
              </View>
              <Text variant="footnote" tone="muted" className="ml-9 mt-2">
                {item.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Banner tone="destructive" title="Checkout didn't start" message={error} className="mt-4" /> : null}

      <Button
        className="mt-5"
        label={plan.priceNgnKobo ? `Pay ${formatNairaFromKobo(plan.priceNgnKobo)}` : 'Activate free plan'}
        size="lg"
        fullWidth
        loading={renew.isPending || payment.verifying}
        onPress={start}
      />
      <Text variant="caption" tone="muted" className="mt-2 text-center">
        Payments are processed securely by Paystack.
      </Text>

      <PaystackSheet {...payment.sheetProps} meta={{ amount: plan.priceNgnKobo }} />
    </View>
  );
}
