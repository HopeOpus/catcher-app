import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/expo';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CreditCard, Hash, Tag, Wallet } from 'lucide-react-native';
import { PaystackSheet, type PaymentOutcome } from '@/components/payments/PaystackSheet';
import { PhotoGrid } from '@/components/property/PhotoGrid';
import { propertyTypeIcon } from '@/components/property/PropertyThumb';
import { Badge, Banner, Button, Card, DetailRow, Input, SegmentedControl, Text } from '@/components/ui';
import { CATEGORIES } from '@/components/item/register/constants';
import { uploadLocalImages } from '@/components/item/register/storage';
import type { FormValues } from '@/components/item/register/types';
import { useActiveAccount } from '@/contexts/account-context';
import {
  QUERY_KEYS,
  useGetCurrentUser,
  useGetPropertyCoverages,
  useGetSharedProfile,
  useGetWalletSummary,
  useStartPropertyCheckout,
  useVerifyPropertyCheckout,
} from '@/services/api-hooks';
import {
  buildArtifactsSnapshot,
  buildCoverageSnapshot,
  convertNgnKoboToWalletCredits,
  createPropertySummary,
  decorateBillingReceiptSnapshot,
  decorateCoverageSnapshot,
  encodeSnapshotParam,
} from '@/lib/checkout-artifacts';
import { inferPaymentUrlOutcome } from '@/hooks/usePaystackCheckout';
import { getPropertyPlanDefinitions } from '@/lib/property-plans';
import { cn, formatNairaFromKobo, formatNumber } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';
import type {
  CheckoutArtifactsSnapshot,
  PropertyCheckoutPayload,
  PropertyCheckoutPaymentMethod,
  PropertyPlanCode,
  PropertySummaryRecord,
} from '@/types/mobile-api';

const PENDING_PAYMENT_KEY = '@catcher/pending-payment';
const STEPS = ['Item', 'Photos', 'Review'] as const;
type Step = 0 | 1 | 2;

type PendingPaymentSnapshot = {
  reference: string;
  checkoutSessionId: string;
  planCode: PropertyPlanCode;
  amount: number;
  ts: number;
  property: PropertySummaryRecord;
};

const defaultValues: FormValues = {
  name: '',
  serial: '',
  category: CATEGORIES[0],
  status: 'safe',
  description: '',
  owner: '',
  email: '',
  phone: '',
  images: [],
};

const SERIAL_HINTS: Record<string, string> = {
  Electronics: 'Phones: dial *#06# for the IMEI. Laptops: check the label underneath or Settings › About.',
  Vehicle: 'Use the VIN, on the dashboard by the windscreen or the driver-side door frame.',
  Jewelry: 'Use the hallmark, certificate or engraving number.',
  Document: 'Use the document or certificate number.',
  Other: 'Use any unique number printed or engraved on the item.',
};

const toPropertyStatus = (value: FormValues['status']) =>
  value === 'stolen' ? ('Stolen' as const) : value === 'unknown' ? ('Flagged' as const) : ('Active' as const);

function StepBar({ step }: { step: Step }) {
  return (
    <View className="flex-row" style={{ gap: 6 }} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
      {STEPS.map((label, index) => (
        <View key={label} className="flex-1">
          <View className={cn('h-1.5 rounded-full', index <= step ? 'bg-brand' : 'bg-input')} />
          <Text
            variant="caption"
            className={cn('mt-1.5 font-semibold', index === step ? 'text-foreground' : 'text-muted-foreground')}
            maxFontSizeMultiplier={1.3}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function RegisterPropertyFlow() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemedColors();
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { isBusiness } = useActiveAccount();
  const scrollRef = useRef<ScrollView>(null);

  const { data: profileData } = useGetSharedProfile();
  const { data: currentUserData } = useGetCurrentUser();
  const { data: walletSummaryData, isLoading: walletLoading } = useGetWalletSummary();
  const coveragesQuery = useGetPropertyCoverages({ limit: 100 });
  const { mutateAsync: startCheckout } = useStartPropertyCheckout();
  const { mutateAsync: verifyCheckout, isPending: verifying } = useVerifyPropertyCheckout();

  const freeUsed = isBusiness || (coveragesQuery.data?.data ?? []).some((coverage) => coverage.planCode === 'free');
  const plans = useMemo(
    () => getPropertyPlanDefinitions(isBusiness ? 'business' : 'personal').filter((plan) => plan.code !== 'free' || !freeUsed),
    [isBusiness, freeUsed]
  );

  const [step, setStep] = useState<Step>(0);
  const [selectedPlan, setSelectedPlan] = useState<PropertyPlanCode>('free');
  const [paymentMethod, setPaymentMethod] = useState<PropertyCheckoutPaymentMethod>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [paymentVisible, setPaymentVisible] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | undefined>();
  const [paymentRef, setPaymentRef] = useState<string | undefined>();
  const [paymentOutcome, setPaymentOutcome] = useState<PaymentOutcome | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  // Default to the free plan only when it's actually available.
  useEffect(() => {
    if (!plans.some((plan) => plan.code === selectedPlan)) {
      setSelectedPlan(plans.find((plan) => plan.code === 'yearly')?.code ?? plans[0]?.code ?? 'monthly');
    }
  }, [plans, selectedPlan]);

  useEffect(() => {
    if (selectedPlan === 'free') setPaymentMethod('cash');
  }, [selectedPlan]);

  const plan = plans.find((item) => item.code === selectedPlan) ?? plans[0];
  const priceKobo = plan?.priceNgnKobo ?? 0;
  const walletCredits = walletSummaryData?.data?.wallet.availableBalanceCredits ?? 0;
  const walletCost = convertNgnKoboToWalletCredits(priceKobo);
  const currentUserId = currentUserData?.data?.user?.id ?? '';
  const ownerName = profileData?.data?.profile.name || currentUserData?.data?.user?.user_metadata?.display_name || '';

  const { control, setValue, reset, getValues } = useForm<FormValues>({ mode: 'onChange', defaultValues });
  const values = (useWatch({ control }) as FormValues) ?? defaultValues;

  const serialError = values.serial && values.serial.trim().length < 4 ? 'A serial number has at least 4 characters.' : null;
  const canContinue =
    step === 0
      ? values.name.trim().length > 0 && values.serial.trim().length >= 4
      : step === 2
        ? paymentMethod !== 'wallet' || selectedPlan === 'free' || (!walletLoading && walletCredits >= walletCost)
        : true;

  const go = (delta: 1 | -1) => {
    Haptics.selectionAsync().catch(() => {});
    setStep((current) => Math.min(2, Math.max(0, current + delta)) as Step);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const resetCheckoutState = useCallback(() => {
    AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
    setPaymentVisible(false);
    setPaymentUrl(undefined);
    setPaymentRef(undefined);
    setPaymentOutcome(null);
    setPaymentMessage(null);
  }, []);

  const finish = useCallback(
    (artifacts: CheckoutArtifactsSnapshot | null) => {
      if (artifacts?.billingReceipt?.receiptNumber) {
        queryClient.setQueryData([QUERY_KEYS.getBillingReceipt, artifacts.billingReceipt.receiptNumber], {
          data: artifacts.billingReceipt,
          error: null,
          status: 200,
          message: '',
        });
      }
      [
        QUERY_KEYS.getProperties,
        QUERY_KEYS.getItemsAnalytics,
        QUERY_KEYS.getWalletSummary,
        QUERY_KEYS.getWalletTransactions,
        QUERY_KEYS.getReferralSummary,
        QUERY_KEYS.getPropertyCoverages,
      ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      reset(defaultValues);
      setStep(0);
      resetCheckoutState();

      const propertyId = artifacts?.property.id;
      if (propertyId) {
        router.replace(`/items/${propertyId}`);
      } else {
        router.back();
      }
      if (artifacts?.billingReceipt?.receiptNumber) {
        setTimeout(() => {
          router.push({
            pathname: '/items/receipts/[receiptNumber]',
            params: { receiptNumber: artifacts.billingReceipt!.receiptNumber, snapshot: encodeSnapshotParam(artifacts) },
          });
        }, 350);
      }
    },
    [queryClient, reset, resetCheckoutState]
  );

  const summaryFromForm = useCallback(
    (fallback?: PropertySummaryRecord) => {
      const form = getValues();
      return createPropertySummary({
        id: fallback?.id ?? '',
        name: form.name.trim() || fallback?.name || 'Registered property',
        type: form.category ?? fallback?.type ?? 'Other',
        serialNumber: form.serial.trim() || fallback?.serialNumber || 'Not available',
        photoUrl: form.images?.[0]?.uri ?? fallback?.photoUrl ?? null,
        dateRegistered: fallback?.dateRegistered ?? new Date().toISOString(),
      });
    },
    [getValues]
  );

  const artifactsFromVerification = useCallback(
    (
      completed: Extract<NonNullable<Awaited<ReturnType<typeof verifyCheckout>>['data']>, { outcome: 'completed' }>,
      fallbackProperty?: PropertySummaryRecord,
      fallbackPlan?: PropertyPlanCode,
      reference?: string
    ) => {
      const property = { ...summaryFromForm(fallbackProperty), id: completed.propertyId };
      const coverage = completed.coverage
        ? decorateCoverageSnapshot(completed.coverage, property)
        : buildCoverageSnapshot({
            coverageId: completed.coverageId,
            property,
            userId: currentUserId,
            planCode: fallbackPlan ?? 'monthly',
            paystackReference: reference ?? null,
          });
      const billingReceipt = completed.billingReceipt ? decorateBillingReceiptSnapshot(completed.billingReceipt, property, coverage) : null;
      return buildArtifactsSnapshot({ checkoutSessionId: completed.checkoutSessionId, property, coverage, billingReceipt });
    },
    [summaryFromForm, currentUserId]
  );

  const submit = async () => {
    if (submitting || !plan) return;
    setSubmitting(true);
    setCheckoutError(null);
    const form = getValues();

    try {
      const token = await getToken({ skipCache: true });
      const images = await uploadLocalImages(form.images ?? [], token);
      setValue('images', images);

      const summary = createPropertySummary({
        id: '',
        name: form.name.trim(),
        type: form.category,
        serialNumber: form.serial.trim(),
        photoUrl: images[0]?.uri ?? null,
        dateRegistered: new Date().toISOString(),
      });

      const payload: PropertyCheckoutPayload = {
        name: summary.name,
        serial_number: summary.serialNumber,
        type: form.category,
        status: toPropertyStatus(form.status),
        plan_code: selectedPlan,
        payment_method: selectedPlan === 'free' ? undefined : paymentMethod,
        description: form.description.trim() || null,
        photo_url: summary.photoUrl,
        photo_urls: images.map((image) => image.uri),
        date_registered: summary.dateRegistered,
      };

      const response = await startCheckout(payload);
      if (response.error || !response.data) {
        const message = response.message || "We couldn't start the checkout.";
        if (selectedPlan === 'free' && message.toLowerCase().includes('free property upload')) {
          setSelectedPlan('yearly');
        }
        setCheckoutError(message);
        return;
      }

      const result = response.data;
      if (result.mode === 'free' || result.mode === 'wallet') {
        const settledAt = new Date().toISOString();
        const property = { ...summary, id: result.propertyId };
        const coverage = buildCoverageSnapshot({
          coverageId: result.coverageId,
          property,
          userId: currentUserId,
          planCode: selectedPlan,
          settledAt,
        });
        const billingReceipt =
          result.mode === 'wallet' && result.receiptNumber
            ? decorateBillingReceiptSnapshot(
                {
                  id: `receipt_${result.receiptNumber}`,
                  receiptNumber: result.receiptNumber,
                  coverageId: coverage.id,
                  checkoutSessionId: result.checkoutSessionId,
                  paymentEventLogId: null,
                  userId: currentUserId,
                  propertyId: property.id,
                  reference: null,
                  planCode: selectedPlan,
                  planName: plan.name,
                  amountKobo: priceKobo,
                  currency: 'NGN',
                  startsAt: settledAt,
                  expiresAt: coverage.expiresAt,
                  issuedAt: settledAt,
                  createdAt: settledAt,
                  updatedAt: settledAt,
                  transactionStatus: 'Confirmed',
                },
                property,
                coverage
              )
            : null;
        finish(buildArtifactsSnapshot({ checkoutSessionId: result.checkoutSessionId, property, coverage, billingReceipt, settledAt }));
        return;
      }

      setPaymentUrl(result.authorizationUrl);
      setPaymentRef(result.reference);
      setPaymentOutcome(null);
      setPaymentMessage(null);
      setPaymentVisible(true);
      AsyncStorage.setItem(
        PENDING_PAYMENT_KEY,
        JSON.stringify({
          reference: result.reference,
          checkoutSessionId: result.checkoutSessionId,
          planCode: selectedPlan,
          amount: priceKobo,
          ts: Date.now(),
          property: summary,
        } satisfies PendingPaymentSnapshot)
      ).catch(() => {});
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "We couldn't start the checkout. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const onPaymentRedirect = useCallback(
    async (url: string) => {
      const urlOutcome = inferPaymentUrlOutcome(url);
      if (urlOutcome === 'cancelled') {
        AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        setPaymentOutcome('cancelled');
        setPaymentMessage('This checkout was cancelled. You were not charged.');
        return;
      }
      if (!paymentRef) return;

      try {
        const verification = await verifyCheckout(paymentRef);
        const data = verification.data;
        if (data?.outcome === 'completed') {
          setPaymentOutcome('completed');
          setPaymentMessage('Payment confirmed. Your property is registered.');
          const artifacts = artifactsFromVerification(data, summaryFromForm(), selectedPlan, paymentRef);
          setTimeout(() => finish(artifacts), 1200);
          return;
        }
        if (data?.outcome === 'pending' || data?.outcome === 'review') {
          setPaymentOutcome(data.outcome);
          setPaymentMessage(data.message || 'Your payment is still being confirmed. We will keep checking.');
          return;
        }
        AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        setPaymentOutcome('failed');
        setPaymentMessage(data?.message || verification.message || "We couldn't confirm this payment.");
      } catch (error) {
        setPaymentOutcome(urlOutcome === 'review' ? 'review' : 'pending');
        setPaymentMessage(error instanceof Error ? error.message : "We couldn't verify the payment right now.");
      }
    },
    [paymentRef, verifyCheckout, artifactsFromVerification, summaryFromForm, selectedPlan, finish]
  );

  // A payment can complete while the app is in the background; check again on launch and resume.
  useEffect(() => {
    let mounted = true;
    const recover = async () => {
      try {
        const raw = await AsyncStorage.getItem(PENDING_PAYMENT_KEY);
        const pending = raw ? (JSON.parse(raw) as Partial<PendingPaymentSnapshot>) : null;
        if (!pending?.reference) return;
        const verification = await verifyCheckout(pending.reference);
        if (!mounted) return;
        const data = verification.data;
        if (data?.outcome === 'completed') {
          finish(artifactsFromVerification(data, pending.property, pending.planCode, pending.reference));
        } else if (data?.outcome === 'failed' || data?.outcome === 'not_found') {
          AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        }
      } catch {
        // Recovery is best-effort.
      }
    };
    recover();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') recover();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [verifyCheckout, finish, artifactsFromVerification]);

  const TypeIcon = propertyTypeIcon(values.category);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <View className="px-5 pb-3 pt-1">
        <StepBar step={step} />
      </View>

      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 }}
      >
        {step === 0 ? (
          <>
            <Text variant="title" accessibilityRole="header">
              What are you registering?
            </Text>
            <Text variant="callout" tone="muted" className="mb-5 mt-1.5">
              The serial number is how buyers find this record in the registry, so enter it exactly.
            </Text>

            <Text variant="footnote" className="mb-2 font-semibold">
              Type
            </Text>
            <View className="mb-5 flex-row flex-wrap" style={{ gap: 8 }}>
              {CATEGORIES.map((category) => {
                const selected = values.category === category;
                const Icon = propertyTypeIcon(category);
                return (
                  <Pressable
                    key={category}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setValue('category', category);
                    }}
                    className={cn(
                      'h-11 flex-row items-center rounded-xl border px-3.5',
                      selected ? 'border-primary bg-primary' : 'border-border bg-card'
                    )}
                    style={{ gap: 8 }}
                  >
                    <Icon size={17} color={selected ? colors.primaryForeground : colors.brand} />
                    <Text variant="callout" className={cn('font-semibold', selected ? 'text-primary-foreground' : 'text-foreground')}>
                      {category}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Input
              label="Name"
              icon={Tag}
              value={values.name}
              onChangeText={(value) => setValue('name', value)}
              placeholder={values.category === 'Vehicle' ? 'e.g. Toyota Corolla 2019' : 'e.g. iPhone 15 Pro, 256GB'}
              returnKeyType="next"
            />
            <Input
              label="Serial number"
              icon={Hash}
              value={values.serial}
              onChangeText={(value) => setValue('serial', value.replace(/\s+/g, '').slice(0, 40).toUpperCase())}
              placeholder={values.category === 'Electronics' ? 'IMEI or serial' : values.category === 'Vehicle' ? 'VIN' : 'Serial or ID number'}
              autoCapitalize="characters"
              autoCorrect={false}
              error={serialError}
              hint={SERIAL_HINTS[values.category]}
            />

            <Text variant="footnote" className="mb-2 font-semibold">
              Current status
            </Text>
            <SegmentedControl<FormValues['status']>
              value={values.status}
              onChange={(value) => setValue('status', value)}
              options={[
                { value: 'safe', label: 'In my possession' },
                { value: 'stolen', label: 'Already stolen' },
              ]}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text variant="title" accessibilityRole="header">
              Add photos
            </Text>
            <Text variant="callout" tone="muted" className="mb-5 mt-1.5">
              Photos of the item and its serial plate make your ownership record much stronger. You can add them later.
            </Text>
            <PhotoGrid images={values.images} onChange={(images) => setValue('images', images)} />
            <View className="mt-6">
              <Input
                label="Description (optional)"
                value={values.description}
                onChangeText={(value) => setValue('description', value)}
                placeholder="Colour, marks, scratches, accessories, where you bought it…"
                multiline
              />
            </View>
          </>
        ) : null}

        {step === 2 && plan ? (
          <>
            <Text variant="title" accessibilityRole="header">
              Review and choose a plan
            </Text>

            <Card className="mt-4" padded={false}>
              <View className="flex-row items-center p-4" style={{ gap: 12 }}>
                <View className="h-12 w-12 items-center justify-center rounded-xl bg-accent">
                  <TypeIcon size={22} color={colors.brand} />
                </View>
                <View className="flex-1">
                  <Text variant="subhead" numberOfLines={1}>
                    {values.name}
                  </Text>
                  <Text variant="footnote" tone="muted" numberOfLines={1}>
                    {values.category} · {values.serial}
                  </Text>
                </View>
                <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setStep(0)}>
                  <Text variant="callout" tone="brand" className="font-semibold">
                    Edit
                  </Text>
                </Pressable>
              </View>
              <View className="mx-4 h-px bg-border" />
              <DetailRow label="Photos" value={values.images.length ? `${values.images.length} added` : 'None'} />
              <DetailRow label="Status" value={values.status === 'stolen' ? 'Reported stolen' : 'Active'} />
              <DetailRow label="Registered to" value={ownerName || 'Your account'} />
            </Card>

            <Text variant="footnote" className="mb-2 mt-6 font-semibold">
              Plan
            </Text>
            <View style={{ gap: 10 }}>
              {plans.map((item) => {
                const active = item.code === selectedPlan;
                return (
                  <Pressable
                    key={item.code}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedPlan(item.code);
                    }}
                    className={cn('rounded-2xl border bg-card p-4', active ? 'border-brand' : 'border-border')}
                    style={{ borderWidth: active ? 2 : 1 }}
                  >
                    <View className="flex-row items-center" style={{ gap: 12 }}>
                      <View className={cn('h-6 w-6 items-center justify-center rounded-full border', active ? 'border-brand bg-brand' : 'border-input')}>
                        {active ? <Check size={14} color={colors.brandForeground} strokeWidth={3} /> : null}
                      </View>
                      <View className="flex-1 flex-row items-center" style={{ gap: 8 }}>
                        <Text variant="subhead">{item.name}</Text>
                        {item.badge ? <Badge label={item.badge} tone="brand" /> : null}
                      </View>
                      <Text variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
                        {item.priceNgnKobo ? formatNairaFromKobo(item.priceNgnKobo) : 'Free'}
                      </Text>
                    </View>
                    <Text variant="footnote" tone="muted" className="ml-9 mt-1.5">
                      {item.description}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {freeUsed && !isBusiness ? (
              <Text variant="footnote" tone="muted" className="mt-2">
                Your one free upload has been used.
              </Text>
            ) : null}

            {selectedPlan !== 'free' ? (
              <>
                <Text variant="footnote" className="mb-2 mt-6 font-semibold">
                  Pay with
                </Text>
                <View className="overflow-hidden rounded-2xl border border-border bg-card">
                  {[
                    { value: 'cash' as const, icon: CreditCard, title: 'Card or bank transfer', detail: `${formatNairaFromKobo(priceKobo)} via Paystack` },
                    {
                      value: 'wallet' as const,
                      icon: Wallet,
                      title: 'Catcher Wallet',
                      detail: walletLoading
                        ? 'Checking balance…'
                        : `${formatNumber(walletCost)} credits · you have ${formatNumber(walletCredits)}`,
                    },
                  ].map((option, index) => {
                    const active = paymentMethod === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        onPress={() => setPaymentMethod(option.value)}
                        className={cn('min-h-[60px] flex-row items-center px-4 py-3 active:bg-muted', index > 0 && 'border-t border-border')}
                        style={{ gap: 12 }}
                      >
                        <option.icon size={20} color={colors.brand} />
                        <View className="flex-1">
                          <Text variant="callout" className="font-medium">
                            {option.title}
                          </Text>
                          <Text variant="footnote" tone="muted">
                            {option.detail}
                          </Text>
                        </View>
                        <View className={cn('h-6 w-6 items-center justify-center rounded-full border', active ? 'border-brand bg-brand' : 'border-input')}>
                          {active ? <Check size={14} color={colors.brandForeground} strokeWidth={3} /> : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
                {paymentMethod === 'wallet' && !walletLoading && walletCredits < walletCost ? (
                  <Banner
                    className="mt-3"
                    tone="warning"
                    title="Not enough credits"
                    message={`You need ${formatNumber(walletCost - walletCredits)} more credits. Pay by card instead, or earn credits by referring friends.`}
                  />
                ) : null}
              </>
            ) : null}

            {checkoutError ? <Banner tone="destructive" title="Checkout didn't go through" message={checkoutError} className="mt-4" /> : null}
          </>
        ) : null}
      </ScrollView>

      <View className="flex-row border-t border-border bg-background px-5 pt-3" style={{ gap: 10, paddingBottom: Math.max(insets.bottom, 12) }}>
        {step > 0 ? <Button label="Back" variant="secondary" size="lg" onPress={() => go(-1)} disabled={submitting} className="px-6" /> : null}
        <View className="flex-1">
          {step < 2 ? (
            <Button label={step === 1 && values.images.length === 0 ? 'Skip for now' : 'Continue'} size="lg" fullWidth disabled={!canContinue} onPress={() => go(1)} />
          ) : (
            <Button
              label={
                selectedPlan === 'free'
                  ? 'Register for free'
                  : paymentMethod === 'wallet'
                    ? `Pay ${formatNumber(walletCost)} credits`
                    : `Pay ${formatNairaFromKobo(priceKobo)}`
              }
              size="lg"
              fullWidth
              loading={submitting || verifying}
              disabled={!canContinue}
              onPress={submit}
            />
          )}
        </View>
      </View>

      <PaystackSheet
        visible={paymentVisible}
        authorizationUrl={paymentUrl}
        meta={{ amount: priceKobo, email: currentUserData?.data?.user?.email ?? undefined }}
        success={paymentOutcome === 'completed'}
        outcome={paymentOutcome}
        outcomeMessage={paymentMessage}
        onClose={() => setPaymentVisible(false)}
        onCompleted={onPaymentRedirect}
      />
    </KeyboardAvoidingView>
  );
}

export default RegisterPropertyFlow;
