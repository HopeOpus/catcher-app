import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  AppState,
  TextInput,
  Pressable,
  Image,
  TouchableOpacity,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { useThemedColors } from '@/hooks/useThemedColors';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/expo';

import { CATEGORIES, STATUSES } from './register/constants';
import { uploadLocalImages } from './register/storage';
import type { FormValues, Img, WizardStep } from './register/types';
import {
  QUERY_KEYS,
  useStartPropertyCheckout,
  useVerifyPropertyCheckout,
  useGetSharedProfile,
  useGetCurrentUser,
  useGetWalletSummary,
} from '@/services/api-hooks';
import { PaystackSheet } from '@/components/payments/PaystackSheet';
import type { PaymentOutcome } from '@/components/payments/PaystackSheet';
import {
  buildArtifactsSnapshot,
  buildCoverageSnapshot,
  convertNgnKoboToWalletCredits,
  createPropertySummary,
  decorateBillingReceiptSnapshot,
  decorateCoverageSnapshot,
  encodeSnapshotParam,
  formatApproxPlanPriceFromNgnKobo,
  formatNgnFromKobo,
  formatPlanCheckoutNote,
  formatWalletCredits,
  getCheckoutPaymentLabel,
  PROPERTY_PLAN_DETAILS,
} from '@/lib/checkout-artifacts';
import { type CurrencyRateSnapshot, useNgnUsdRate } from '@/lib/mobile-currency-display';
import {
  CheckoutArtifactsSnapshot,
  PropertyCheckoutPaymentMethod,
  PropertyPlanCode,
  PropertyCheckoutPayload,
} from '@/types/mobile-api';

// Storage keys
const PENDING_PAYMENT_KEY = '@catcher/pending-payment';
type PendingPaymentSnapshot = {
  reference: string;
  checkoutSessionId: string;
  planCode: PropertyPlanCode;
  amount: number;
  ts: number;
  property: ReturnType<typeof createPropertySummary>;
};

const formatPlanPrice = (priceKobo: number, snapshot?: CurrencyRateSnapshot | null) =>
  priceKobo === 0 ? 'Free' : formatApproxPlanPriceFromNgnKobo(priceKobo, snapshot);

const mapLegacyStatusToPropertyStatus = (value: FormValues['status']) => {
  if (value === 'stolen') return 'Stolen' as const;
  if (value === 'unknown') return 'Flagged' as const;
  return 'Active' as const;
};

const urlContains = (value: string, token: string) => value.toLowerCase().includes(token.toLowerCase());

const inferPaymentUrlOutcome = (url: string): PaymentOutcome | null => {
  if (
    urlContains(url, 'checkout=cancelled') ||
    urlContains(url, '/payments/paystack/cancel') ||
    urlContains(url, 'cancelled') ||
    urlContains(url, 'canceled')
  ) {
    return 'cancelled';
  }

  if (urlContains(url, 'checkout=failed') || urlContains(url, 'status=failed')) {
    return 'failed';
  }

  if (urlContains(url, 'checkout=review')) {
    return 'review';
  }

  if (urlContains(url, 'checkout=processing')) {
    return 'pending';
  }

  if (urlContains(url, 'checkout=success') || urlContains(url, 'success=true')) {
    return 'completed';
  }

  return null;
};

// Default form values
const defaultValues: FormValues = {
  name: '',
  serial: '',
  category: CATEGORIES[0],
  status: STATUSES[0],
  description: '',
  owner: '',
  email: '',
  phone: '',
  images: [],
};

// Step configuration
const STEPS: { title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { title: 'Basics', subtitle: 'Item identification', icon: 'cube-outline' },
  { title: 'Category', subtitle: 'Classification', icon: 'grid-outline' },
  { title: 'Media', subtitle: 'Photos & details', icon: 'images-outline' },
  { title: 'Contact', subtitle: 'Owner information', icon: 'person-outline' },
  { title: 'Review', subtitle: 'Confirm & pay', icon: 'checkmark-circle-outline' },
];

// ============================================================================
// ANIMATED PROGRESS BAR
// ============================================================================
const AnimatedProgressBar: React.FC<{ step: WizardStep; total: number }> = ({ step, total }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming((step + 1) / total, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, step, total]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View className="h-1.5 w-full rounded-full bg-muted/40 overflow-hidden">
      <Animated.View
        style={progressStyle}
        className="h-full rounded-full"
      >
        <LinearGradient
          colors={['#6366f1', '#8b5cf6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, borderRadius: 999 }}
        />
      </Animated.View>
    </View>
  );
};

// ============================================================================
// STEP INDICATOR DOTS
// ============================================================================
const StepIndicator: React.FC<{ step: WizardStep; total: number; colors: any }> = ({
  step,
  total,
  colors,
}) => {
  return (
    <View className="flex-row items-center justify-center mb-6">
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index === step;
        const isCompleted = index < step;

        return (
          <React.Fragment key={index}>
            <Animated.View
              entering={FadeIn.delay(index * 50)}
              className={`items-center justify-center rounded-full ${
                isActive
                  ? 'w-10 h-10'
                  : isCompleted
                  ? 'w-8 h-8'
                  : 'w-8 h-8'
              }`}
              style={{
                backgroundColor: isActive
                  ? colors.primary
                  : isCompleted
                  ? '#10b981'
                  : 'rgba(128,128,128,0.2)',
              }}
            >
              {isCompleted ? (
                <Ionicons name="checkmark" size={14} color="#ffffff" />
              ) : (
                <Text
                  className={`text-xs font-bold ${
                    isActive ? 'text-white' : 'text-muted-foreground'
                  }`}
                >
                  {index + 1}
                </Text>
              )}
            </Animated.View>
            {index < total - 1 && (
              <View
                className={`w-6 h-0.5 mx-1 rounded-full ${
                  index < step ? 'bg-emerald-500' : 'bg-muted/0'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

// ============================================================================
// PREMIUM INPUT FIELD
// ============================================================================
const PremiumInput: React.FC<{
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  multiline?: boolean;
  maxLength?: number;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  colors: any;
  theme: string;
  characterCount?: boolean;
}> = ({
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  onBlur,
  error,
  required,
  multiline,
  maxLength,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  colors,
  theme,
  characterCount,
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Animated.View entering={FadeInDown.springify()} className="mb-4">
      <View className="flex-row items-center mb-2">
        <Ionicons name={icon} size={14} color={colors.mutedForeground} />
        <Text className="text-xs font-medium text-muted-foreground ml-2 uppercase tracking-wide">
          {label}
        </Text>
        {required && (
          <Text className="text-xs text-rose-500 ml-1">*</Text>
        )}
      </View>

      <View
        className={`rounded-2xl overflow-hidden border ${
          error
            ? 'border-rose-500/50'
            : isFocused
            ? 'border-primary/50'
            : 'border-border/40'
        }`}
      >
        <BlurView
          intensity={theme === 'dark' ? 20 : 40}
          tint={theme === 'dark' ? 'dark' : 'light'}
          style={{ paddingHorizontal: 16, paddingVertical: multiline ? 14 : 0 }}
        >
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onBlur={() => {
              setIsFocused(false);
              onBlur?.();
            }}
            onFocus={() => setIsFocused(true)}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            className={`text-foreground text-[15px] ${multiline ? 'min-h-[80px]' : 'h-12'}`}
            multiline={multiline}
            maxLength={maxLength}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            textAlignVertical={multiline ? 'top' : 'center'}
          />
        </BlurView>
      </View>

      <View className="flex-row justify-between mt-1.5">
        {error ? (
          <Text className="text-[11px] text-rose-500">{error}</Text>
        ) : (
          <View />
        )}
        {characterCount && maxLength && (
          <Text className="text-[10px] text-muted-foreground">
            {value.length}/{maxLength}
          </Text>
        )}
      </View>
    </Animated.View>
  );
};

// ============================================================================
// CATEGORY CHIP
// ============================================================================
const CategoryChip: React.FC<{
  label: string;
  selected: boolean;
  onPress: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  delay: number;
}> = ({ label, selected, onPress, icon, delay }) => {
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

  return (
    <Animated.View
      entering={FadeInUp.delay(delay).springify()}
      style={chipStyle}
      className="mr-2 mb-2"
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className={`px-4 py-3 rounded-2xl flex-row items-center ${
          selected
            ? 'bg-primary'
            : 'bg-muted/30 border border-border/40'
        }`}
      >
        <Ionicons
          name={icon}
          size={16}
          color={selected ? '#ffffff' : '#9ca3af'}
        />
        <Text
          className={`text-sm font-medium ml-2 ${
            selected ? 'text-white' : 'text-muted-foreground'
          }`}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

// ============================================================================
// STATUS SELECTOR
// ============================================================================
const StatusSelector: React.FC<{
  value: string;
  onChange: (value: string) => void;
  theme: string;
}> = ({ value, onChange, theme }) => {
  const statusConfig = {
    safe: {
      label: 'Safe',
      icon: 'shield-checkmark' as const,
      color: '#10b981',
      bg: 'bg-emerald-500/10',
      activeBg: ['#059669', '#10b981'] as [string, string],
    },
    stolen: {
      label: 'Stolen',
      icon: 'alert-circle' as const,
      color: '#ef4444',
      bg: 'bg-red-500/10',
      activeBg: ['#dc2626', '#ef4444'] as [string, string],
    },
    unknown: {
      label: 'Unknown',
      icon: 'help-circle' as const,
      color: '#f59e0b',
      bg: 'bg-amber-500/10',
      activeBg: ['#d97706', '#f59e0b'] as [string, string],
    },
  };

  return (
    <View className="flex-row gap-2">
      {STATUSES.map((status, index) => {
        const config = statusConfig[status];
        const isSelected = value === status;

        return (
          <Animated.View
            key={status}
            entering={FadeInUp.delay(100 + index * 80).springify()}
            className="flex-1"
          >
            <Pressable
              onPress={() => onChange(status)}
              className="rounded-2xl overflow-hidden"
            >
              {isSelected ? (
                <LinearGradient
                  colors={config.activeBg}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingVertical: 16,
                    alignItems: 'center',
                    borderRadius: 16,
                  }}
                >
                  <Ionicons name={config.icon} size={24} color="#ffffff" />
                  <Text className="text-white font-semibold text-sm mt-2">
                    {config.label}
                  </Text>
                </LinearGradient>
              ) : (
                <BlurView
                  intensity={theme === 'dark' ? 20 : 40}
                  tint={theme === 'dark' ? 'dark' : 'light'}
                  style={{
                    paddingVertical: 16,
                    alignItems: 'center',
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: 'rgba(128,128,128,0.2)',
                  }}
                >
                  <Ionicons name={config.icon} size={24} color={config.color} />
                  <Text className="text-muted-foreground font-medium text-sm mt-2">
                    {config.label}
                  </Text>
                </BlurView>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
};

// ============================================================================
// IMAGE PICKER CARD
// ============================================================================
const ImagePickerCard: React.FC<{
  images: Img[];
  onPickImages: () => void;
  onRemoveImage: (id: string) => void;
  theme: string;
  colors: any;
}> = ({ images, onPickImages, onRemoveImage, theme, colors }) => {
  return (
    <Animated.View entering={FadeInDown.delay(100).springify()}>
      {/* Image Picker Button */}
      <Pressable
        onPress={onPickImages}
        className="rounded-2xl overflow-hidden mb-4"
      >
        <LinearGradient
          colors={
            theme === 'dark'
              ? ['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.1)']
              : ['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: 32,
            alignItems: 'center',
            borderRadius: 16,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: 'rgba(99, 102, 241, 0.3)',
          }}
        >
          <View className="w-14 h-14 rounded-full bg-primary/20 items-center justify-center mb-3">
            <Ionicons name="cloud-upload-outline" size={28} color={colors.primary} />
          </View>
          <Text className="text-base font-semibold text-primary mb-1">
            Add Photos
          </Text>
          <Text className="text-xs text-muted-foreground">
            Select up to 6 images from your gallery
          </Text>
        </LinearGradient>
      </Pressable>

      {/* Image Grid */}
      {images.length > 0 && (
        <View className="flex-row flex-wrap -mx-1">
          {images.map((img, index) => (
            <Animated.View
              key={img.id}
              entering={FadeInUp.delay(index * 50).springify()}
              className="w-1/3 p-1"
            >
              <View className="aspect-square rounded-xl overflow-hidden border border-border/30">
                <Image
                  source={{ uri: img.uri }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => onRemoveImage(img.id)}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 items-center justify-center"
                >
                  <Ionicons name="close" size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </Animated.View>
          ))}
        </View>
      )}

      {images.length > 0 && (
        <Text className="text-xs text-muted-foreground text-center mt-2">
          {images.length}/6 images added
        </Text>
      )}
    </Animated.View>
  );
};

// ============================================================================
// REVIEW ITEM ROW
// ============================================================================
const ReviewRow: React.FC<{
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  delay: number;
}> = ({ label, value, icon, delay }) => (
  <Animated.View
    entering={SlideInRight.delay(delay).springify()}
    className="flex-row items-center py-3 border-b border-border/20"
  >
    <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center mr-3">
      <Ionicons name={icon} size={14} color="#6366f1" />
    </View>
    <View className="flex-1">
      <Text className="text-xs text-muted-foreground">{label}</Text>
      <Text className="text-sm font-medium text-foreground mt-0.5" numberOfLines={2}>
        {value || '—'}
      </Text>
    </View>
  </Animated.View>
);

const PlanOptionCard: React.FC<{
  code: PropertyPlanCode;
  selected: boolean;
  onPress: () => void;
  usdRateSnapshot?: CurrencyRateSnapshot | null;
}> = ({ code, selected, onPress, usdRateSnapshot }) => {
  const plan = PROPERTY_PLAN_DETAILS[code];

  return (
    <Animated.View entering={FadeInUp.springify()} className="mb-3">
      <Pressable
        onPress={onPress}
        className={`rounded-2xl border px-4 py-4 ${
          selected ? 'border-primary bg-primary/5' : 'border-border/30 bg-muted/10'
        }`}
      >
        <View className="flex-row flex-wrap items-start justify-between gap-3">
          <View className="min-w-0 flex-1 pr-3">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-base font-semibold text-foreground">{plan.name}</Text>
              {plan.badge ? (
                <View className="rounded-full bg-amber-500/15 px-2 py-1">
                  <Text className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">
                    {plan.badge}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className="mt-1 text-xs text-muted-foreground">{plan.description}</Text>
          </View>
          <View className="min-w-[112px] items-end self-start">
            <Text className="text-lg font-bold text-foreground">{formatPlanPrice(plan.priceKobo, usdRateSnapshot)}</Text>
            <Text className="mt-1 text-right text-[11px] text-muted-foreground">
              {formatPlanCheckoutNote(plan.priceKobo)}
            </Text>
            <View
              className={`mt-2 h-6 w-6 rounded-full border items-center justify-center ${
                selected ? 'border-primary bg-primary' : 'border-border/60'
              }`}
            >
              {selected ? <Ionicons name="checkmark" size={14} color="#ffffff" /> : null}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

// ============================================================================
// PAYMENT CARD
// ============================================================================
const PaymentCard: React.FC<{
  selectedPlan: PropertyPlanCode;
  selectedPaymentMethod: PropertyCheckoutPaymentMethod;
  onSelectPaymentMethod: (method: PropertyCheckoutPaymentMethod) => void;
  walletAvailableCredits: number;
  walletCreditCost: number;
  walletCreditsShortfall: number;
  isWalletLoading: boolean;
  theme: string;
  colors: any;
  usdRateSnapshot?: CurrencyRateSnapshot | null;
}> = ({
  selectedPlan,
  selectedPaymentMethod,
  onSelectPaymentMethod,
  walletAvailableCredits,
  walletCreditCost,
  walletCreditsShortfall,
  isWalletLoading,
  theme,
  colors,
  usdRateSnapshot,
}) => {
  const plan = PROPERTY_PLAN_DETAILS[selectedPlan];
  const isFree = plan.priceKobo === 0;
  const canUseWallet = walletAvailableCredits >= walletCreditCost;

  return (
  <Animated.View entering={FadeInUp.delay(300).springify()} className="mt-4">
    <LinearGradient
      colors={
        isFree
          ? ['rgba(16, 185, 129, 0.1)', 'rgba(5, 150, 105, 0.05)']
          : theme === 'dark'
          ? ['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.1)']
          : ['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: isFree ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.2)',
      }}
    >
      <View className="flex-row flex-wrap items-start justify-between gap-3 mb-3">
        <View className="min-w-0 flex-1 flex-row items-center">
          <View
            className={`w-10 h-10 rounded-xl items-center justify-center ${
              isFree ? 'bg-emerald-500/20' : 'bg-primary/20'
            }`}
          >
            <Ionicons
              name={isFree ? 'checkmark-circle' : 'card'}
              size={20}
              color={isFree ? '#10b981' : colors.primary}
            />
          </View>
          <View className="ml-3">
            <Text className="text-sm font-semibold text-foreground">
              {plan.name} Plan
            </Text>
            <Text className="text-xs text-muted-foreground">
              {isFree
                ? 'Activates immediately if your free slot is still available'
                : 'Choose between secure cash checkout and Catcher Security Credit'}
            </Text>
          </View>
        </View>
        <View className="max-w-[148px] items-end self-start">
          {isFree ? (
            <View className="self-start rounded-full bg-emerald-500/20 px-3 py-1">
              <Text className="text-xs font-bold text-emerald-600">FREE</Text>
            </View>
          ) : (
            <>
              <Text className="text-right text-2xl font-bold text-foreground">
                {formatPlanPrice(plan.priceKobo, usdRateSnapshot)}
              </Text>
              <Text className="mt-1 text-right text-[11px] text-muted-foreground">
                {formatPlanCheckoutNote(plan.priceKobo)}
              </Text>
            </>
          )}
        </View>
      </View>

      <Text className="text-xs text-muted-foreground">{plan.description}</Text>

      {!isFree && (
        <View className="mt-4 border-t border-border/20 pt-4">
          <Text className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Payment Method
          </Text>

          <View className="gap-3">
            <Pressable
              onPress={() => onSelectPaymentMethod('cash')}
              className={`rounded-2xl border px-4 py-4 ${
                selectedPaymentMethod === 'cash' ? 'border-primary bg-primary/5' : 'border-border/30 bg-background/60'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <View className="flex-row items-center">
                    <Ionicons name="card-outline" size={18} color={colors.primary} />
                    <Text className="ml-2 text-sm font-semibold text-foreground">Cash / Paystack</Text>
                  </View>
                  <Text className="mt-1 text-xs text-muted-foreground">
                    We display {formatPlanPrice(plan.priceKobo, usdRateSnapshot)} for clarity, then settle {formatNgnFromKobo(plan.priceKobo)} securely with Paystack card and bank channels.
                  </Text>
                </View>
                <View
                  className={`h-6 w-6 items-center justify-center rounded-full border ${
                    selectedPaymentMethod === 'cash' ? 'border-primary bg-primary' : 'border-border/60'
                  }`}
                >
                  {selectedPaymentMethod === 'cash' ? <Ionicons name="checkmark" size={14} color="#ffffff" /> : null}
                </View>
              </View>
            </Pressable>

            <Pressable
              onPress={() => {
                if (!isWalletLoading && canUseWallet) {
                  onSelectPaymentMethod('wallet');
                }
              }}
              disabled={isWalletLoading || !canUseWallet}
              className={`rounded-2xl border px-4 py-4 ${
                selectedPaymentMethod === 'wallet'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-border/30 bg-background/60'
              } ${isWalletLoading || !canUseWallet ? 'opacity-70' : ''}`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <View className="flex-row items-center">
                    <Ionicons name="wallet-outline" size={18} color="#10b981" />
                    <Text className="ml-2 text-sm font-semibold text-foreground">Catcher Security Credit</Text>
                  </View>
                  <Text className="mt-1 text-xs text-muted-foreground">
                    {isWalletLoading
                      ? 'Checking your wallet balance...'
                      : `Use ${formatWalletCredits(walletCreditCost)} from your wallet balance.`}
                  </Text>
                  <Text className="mt-2 text-[11px] text-muted-foreground">
                    {isWalletLoading
                      ? 'Wallet availability will appear in a moment.'
                      : canUseWallet
                        ? `Available now: ${formatWalletCredits(walletAvailableCredits)}`
                        : `Need ${formatWalletCredits(walletCreditsShortfall)} more to use wallet checkout.`}
                  </Text>
                </View>
                <View
                  className={`h-6 w-6 items-center justify-center rounded-full border ${
                    selectedPaymentMethod === 'wallet'
                      ? 'border-emerald-500 bg-emerald-500'
                      : 'border-border/60'
                  }`}
                >
                  {selectedPaymentMethod === 'wallet' ? <Ionicons name="checkmark" size={14} color="#ffffff" /> : null}
                </View>
              </View>
            </Pressable>
          </View>

          <View className="mt-3 flex-row items-center">
            <Ionicons
              name={selectedPaymentMethod === 'wallet' ? 'wallet' : 'shield-checkmark'}
              size={14}
              color={selectedPaymentMethod === 'wallet' ? '#10b981' : '#10b981'}
            />
            <Text className="ml-2 text-xs text-muted-foreground">
              {selectedPaymentMethod === 'wallet'
                ? 'Wallet checkout uses Catcher Security Credit only. No split payment in this first release.'
                : '256-bit SSL encrypted cash checkout powered by Paystack.'}
            </Text>
          </View>
        </View>
      )}
    </LinearGradient>
  </Animated.View>
  );
};

// ============================================================================
// NAVIGATION BUTTONS
// ============================================================================
const NavigationButtons: React.FC<{
  step: WizardStep;
  canProceed: boolean;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
  selectedPlan: PropertyPlanCode;
  selectedPaymentMethod: PropertyCheckoutPaymentMethod;
}> = ({
  step,
  canProceed,
  submitting,
  onBack,
  onNext,
  onSubmit,
  selectedPlan,
  selectedPaymentMethod,
}) => {
  const scale = useSharedValue(1);
  const selectedPlanDetails = PROPERTY_PLAN_DETAILS[selectedPlan];
  const isFree = selectedPlanDetails.priceKobo === 0;

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (canProceed && !submitting) {
      scale.value = withSpring(0.97);
    }
  };
  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <View className="flex-row items-center gap-3 pt-4">
      {/* Back Button */}
      <TouchableOpacity
        onPress={onBack}
        disabled={step === 0 || submitting}
        className={`w-12 h-12 rounded-2xl items-center justify-center border border-border/40 ${
          step === 0 || submitting ? 'opacity-40' : ''
        }`}
      >
        <Ionicons name="chevron-back" size={20} color="#9ca3af" />
      </TouchableOpacity>

      {/* Next/Submit Button */}
      <Animated.View style={buttonStyle} className="flex-1">
        {step < 4 ? (
          <Pressable
            onPress={onNext}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={!canProceed || submitting}
            className="overflow-hidden rounded-2xl"
          >
            <LinearGradient
              colors={
                canProceed && !submitting
                  ? ['#6366f1', '#8b5cf6']
                  : ['#4b5563', '#6b7280']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                height: 56,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 16,
              }}
            >
              <Text className="text-white font-semibold text-base mr-2">Continue</Text>
              <Ionicons name="arrow-forward" size={18} color="#ffffff" />
            </LinearGradient>
          </Pressable>
        ) : (
          <Pressable
            onPress={onSubmit}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={!canProceed || submitting}
            className="overflow-hidden rounded-2xl"
          >
            <LinearGradient
              colors={
                canProceed && !submitting
                  ? isFree
                    ? ['#059669', '#10b981']
                    : selectedPaymentMethod === 'wallet'
                      ? ['#0f766e', '#10b981']
                    : ['#6366f1', '#8b5cf6']
                  : ['#4b5563', '#6b7280']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                height: 56,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 16,
              }}
            >
              {submitting ? (
                <>
                  <ActivityIndicator size="small" color="#ffffff" />
                  <Text className="text-white font-semibold text-base ml-2">Processing...</Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name={isFree ? 'checkmark-circle' : selectedPaymentMethod === 'wallet' ? 'wallet' : 'card'}
                    size={20}
                    color="#ffffff"
                  />
                  <Text className="text-white font-semibold text-base ml-2">
                    {isFree
                      ? selectedPlanDetails.buttonLabel
                      : `Pay ${getCheckoutPaymentLabel(selectedPaymentMethod, selectedPlanDetails.priceKobo)}`}
                  </Text>
                </>
              )}
            </LinearGradient>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
};

// ============================================================================
// MAIN WIZARD COMPONENT
// ============================================================================
const RegisterItemWizard: React.FC = () => {
  const { theme, colors } = useThemedColors();
  const { getToken } = useAuth();
  const [step, setStep] = useState<WizardStep>(0);
  const [submitting, setSubmitting] = useState(false);
  const [registrationInProgress, setRegistrationInProgress] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PropertyPlanCode>('free');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PropertyCheckoutPaymentMethod>('cash');

  const [paymentVisible, setPaymentVisible] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | undefined>();
  const [paymentRef, setPaymentRef] = useState<string | undefined>();
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [paymentOutcome, setPaymentOutcome] = useState<PaymentOutcome | null>(null);
  const [paymentOutcomeMessage, setPaymentOutcomeMessage] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const scrollViewRef = useRef<ScrollView>(null);

  const { mutateAsync: startCheckout, isPending: isStartingCheckout } = useStartPropertyCheckout();
  const { mutateAsync: verifyCheckout, isPending: isVerifyPay } = useVerifyPropertyCheckout();
  const { data: profileData } = useGetSharedProfile();
  const { data: currentUserData } = useGetCurrentUser();
  const { data: walletSummaryData, isLoading: isWalletSummaryLoading } = useGetWalletSummary();
  const { data: usdRateSnapshot } = useNgnUsdRate();
  const selectedPlanDetails = PROPERTY_PLAN_DETAILS[selectedPlan];
  const currentUserId = currentUserData?.data?.user?.id ?? '';
  const walletAvailableCredits = walletSummaryData?.data?.wallet.availableBalanceCredits ?? 0;
  const walletCreditCost = convertNgnKoboToWalletCredits(selectedPlanDetails.priceKobo);
  const walletCreditsShortfall = Math.max(walletCreditCost - walletAvailableCredits, 0);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    mode: 'onChange',
    defaultValues,
  });

  const formValues = (useWatch({ control }) as FormValues) ?? defaultValues;
  const { name, serial, category, status } = formValues;

  useEffect(() => {
    if (selectedPlan === 'free' && selectedPaymentMethod !== 'cash') {
      setSelectedPaymentMethod('cash');
    }
  }, [selectedPlan, selectedPaymentMethod]);

  // Prefill owner info from profile/user on mount
  const prefillAppliedRef = useRef(false);
  useEffect(() => {
    if (prefillAppliedRef.current) return;

    const profile = profileData?.data?.profile;
    const user = currentUserData?.data?.user;

    if (profile || user) {
      // Only prefill if fields are empty (don't overwrite user input)
      const currentValues = getValues();

      // Prefill owner name from the shared profile
      if (!currentValues.owner && profile?.name) {
        setValue('owner', profile.name, { shouldDirty: false });
      }

      // Prefill email from auth user
      if (!currentValues.email && user?.email) {
        setValue('email', user.email, { shouldDirty: false });
      }

      // Prefill phone from the shared profile
      if (!currentValues.phone && profile?.phoneNumber) {
        setValue('phone', profile.phoneNumber, { shouldDirty: false });
      }

      prefillAppliedRef.current = true;
    }
  }, [profileData, currentUserData, setValue, getValues]);

  // Validation per step
  const nextEnabled = useMemo(() => {
    if (step === 0) return !!name.trim() && !!serial.trim() && serial.trim().length >= 4;
    if (step === 1) return !!category && !!status;
    if (step === 4) {
      if (!name.trim() || !serial.trim()) return false;
      if (selectedPlan !== 'free' && selectedPaymentMethod === 'wallet') {
        return !isWalletSummaryLoading && walletAvailableCredits >= walletCreditCost;
      }
      return true;
    }
    return true;
  }, [
    step,
    name,
    serial,
    category,
    status,
    selectedPlan,
    selectedPaymentMethod,
    isWalletSummaryLoading,
    walletAvailableCredits,
    walletCreditCost,
  ]);

  // Navigation
  const go = useCallback((direction: 1 | -1) => {
    setStep((prev) => {
      const target = Math.min(4, Math.max(0, prev + direction)) as WizardStep;
      return target;
    });
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  // Serial number handler
  const handleSerialChange = useCallback(
    (value: string) => {
      const cleaned = value.replace(/\s+/g, '').slice(0, 40).toUpperCase();
      setValue('serial', cleaned, { shouldDirty: true, shouldValidate: true });
    },
    [setValue]
  );

  // Category icons
  const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    Electronics: 'laptop-outline',
    Jewelry: 'diamond-outline',
    Vehicle: 'car-outline',
    Document: 'document-text-outline',
    Other: 'ellipsis-horizontal-outline',
  };

  // Image handlers
  const pickImages = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow access to pick images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      selectionLimit: 6 - (formValues.images?.length ?? 0),
      base64: true,
    });

    if (result.canceled) return;

    const existing = formValues.images ?? [];
    const existingUris = new Set(existing.map((img) => img.uri));

    const picked: Img[] = result.assets
      .filter((asset) => asset.uri && !existingUris.has(asset.uri))
      .map((asset) => ({
        id: asset.assetId || asset.uri,
        kind: 'file',
        uri: asset.uri,
        filename: asset.fileName,
        base64: asset.base64 ?? null,
      }));

    if (picked.length === 0) return;
    setValue('images', [...existing, ...picked].slice(0, 6), { shouldDirty: true });
  }, [formValues.images, setValue]);

  const removeImage = useCallback(
    (id: string) => {
      const current = formValues.images ?? [];
      setValue(
        'images',
        current.filter((img) => img.id !== id),
        { shouldDirty: true }
      );
    },
    [formValues.images, setValue]
  );

  const resetCheckoutState = useCallback(() => {
    AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
    setPaymentVisible(false);
    setPaymentUrl(undefined);
    setPaymentRef(undefined);
    setPaymentVerified(false);
    setPaymentOutcome(null);
    setPaymentOutcomeMessage(null);
  }, []);

  const cacheCheckoutArtifacts = useCallback(
    (artifacts: CheckoutArtifactsSnapshot) => {
      if (artifacts.coverage?.id) {
        queryClient.setQueryData([QUERY_KEYS.getCoverage, artifacts.coverage.id], artifacts.coverage);
      }

      if (artifacts.billingReceipt?.receiptNumber) {
        queryClient.setQueryData(
          [QUERY_KEYS.getBillingReceipt, artifacts.billingReceipt.receiptNumber],
          artifacts.billingReceipt,
        );
      }
    },
    [queryClient],
  );

  const openArtifactsScreen = useCallback((artifacts: CheckoutArtifactsSnapshot) => {
    if (artifacts.billingReceipt?.receiptNumber) {
      router.push({
        pathname: '/items/receipts/[receiptNumber]' as any,
        params: {
          receiptNumber: artifacts.billingReceipt.receiptNumber,
          snapshot: encodeSnapshotParam(artifacts),
        },
      });
      return;
    }

    if (artifacts.coverage?.id) {
      router.push({
        pathname: '/items/coverage/[coverageId]' as any,
        params: {
          coverageId: artifacts.coverage.id,
          snapshot: encodeSnapshotParam(artifacts),
        },
      });
      return;
    }

    router.push({
      pathname: '/items/[id]',
      params: { id: artifacts.property.id },
    });
  }, []);

  const finalizeSuccessfulRegistration = useCallback(
    (
      message: string,
      options?: {
        showAlert?: boolean;
        artifacts?: CheckoutArtifactsSnapshot | null;
      },
    ) => {
      if (options?.artifacts) {
        cacheCheckoutArtifacts(options.artifacts);
      }

      if (options?.showAlert !== false) {
        Alert.alert(
          'Success!',
          message,
          [
            options?.artifacts
              ? {
                  text: options.artifacts.billingReceipt ? 'View Receipt' : 'View Coverage',
                  onPress: () => openArtifactsScreen(options.artifacts!),
                }
              : null,
            { text: options?.artifacts ? 'Later' : 'OK', onPress: () => {} },
          ].filter(Boolean) as { text: string; onPress: () => void }[],
        );
      }
      reset({ ...defaultValues, category: formValues.category, status: formValues.status });
      setStep(0);
      setSelectedPlan('free');
      setSelectedPaymentMethod('cash');
      setRegistrationInProgress(false);
      prefillAppliedRef.current = false;
      resetCheckoutState();
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getItemsAnalytics] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getWalletSummary] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getWalletTransactions] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getReferralSummary] });

      if (options?.showAlert === false && options?.artifacts) {
        openArtifactsScreen(options.artifacts);
      }
    },
    [
      cacheCheckoutArtifacts,
      formValues.category,
      formValues.status,
      openArtifactsScreen,
      queryClient,
      reset,
      resetCheckoutState,
    ],
  );

  const buildPropertySummaryFromForm = useCallback(
    (fallback?: PendingPaymentSnapshot['property']) => {
      const values = getValues();
      const images = values.images ?? [];

      return createPropertySummary({
        id: fallback?.id ?? '',
        name: values.name.trim() || fallback?.name || 'Registered Property',
        type: values.category ?? fallback?.type ?? 'Other',
        serialNumber: values.serial.trim() || fallback?.serialNumber || 'Not available',
        photoUrl: images[0]?.uri ?? fallback?.photoUrl ?? null,
        dateRegistered: fallback?.dateRegistered ?? new Date().toISOString(),
      });
    },
    [getValues],
  );

  const buildArtifactsFromVerification = useCallback(
    (
      completed: Extract<NonNullable<Awaited<ReturnType<typeof verifyCheckout>>['data']>, { outcome: 'completed' }>,
      fallbackProperty?: PendingPaymentSnapshot['property'],
      fallbackPlanCode?: PropertyPlanCode,
    ) => {
      const property = {
        ...buildPropertySummaryFromForm(fallbackProperty),
        id: completed.propertyId,
      };

      const coverage =
        completed.coverage
          ? decorateCoverageSnapshot(completed.coverage, property)
          : buildCoverageSnapshot({
              coverageId: completed.coverageId,
              property,
              userId: currentUserId,
              planCode: fallbackPlanCode ?? 'monthly',
              paystackReference: paymentRef ?? null,
            });

      const billingReceipt = completed.billingReceipt
        ? decorateBillingReceiptSnapshot(completed.billingReceipt, property, coverage)
        : null;

      return buildArtifactsSnapshot({
        checkoutSessionId: completed.checkoutSessionId,
        property,
        coverage,
        billingReceipt,
      });
    },
    [buildPropertySummaryFromForm, currentUserId, paymentRef],
  );

  // Submit registration
  const submitRegistration = useCallback(
    async (values: FormValues) => {
      // Prevent double submissions
      if (submitting || registrationInProgress) {
        console.log('Registration already in progress, skipping');
        return;
      }

      setSubmitting(true);
      setRegistrationInProgress(true);

      try {
        setPaymentVisible(false);
        setPaymentUrl(undefined);
        setPaymentRef(undefined);
        setPaymentVerified(false);
        setPaymentOutcome(null);
        setPaymentOutcomeMessage(null);
        await AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});

        // Upload images
        const directAuthToken = await getToken({ skipCache: true });
        const processedImages = await uploadLocalImages(values.images ?? [], directAuthToken);
        setValue('images', processedImages, { shouldDirty: true });
        const propertySummary = createPropertySummary({
          id: '',
          name: values.name.trim(),
          type: values.category,
          serialNumber: values.serial.trim(),
          photoUrl: processedImages[0]?.uri ?? null,
          dateRegistered: new Date().toISOString(),
        });

        const payload: PropertyCheckoutPayload = {
          name: propertySummary.name,
          serial_number: propertySummary.serialNumber,
          type: values.category,
          status: mapLegacyStatusToPropertyStatus(values.status),
          plan_code: selectedPlan,
          payment_method: selectedPlan === 'free' ? undefined : selectedPaymentMethod,
          description: values.description.trim() || null,
          photo_url: propertySummary.photoUrl,
          photo_urls: processedImages.map((img) => img.uri),
          date_registered: propertySummary.dateRegistered,
        };

        const checkoutResponse = await startCheckout(payload);

        if (checkoutResponse.error || !checkoutResponse.data) {
          const message = checkoutResponse.message || 'Unable to start checkout right now.';
          if (
            selectedPlan === 'free' &&
            typeof message === 'string' &&
            message.toLowerCase().includes('free property upload')
          ) {
            setSelectedPlan('monthly');
          }
          Alert.alert('Checkout Failed', message);
          setRegistrationInProgress(false);
          return;
        }

        if (checkoutResponse.data.mode === 'free') {
          const settledAt = new Date().toISOString();
          const finalizedProperty = {
            ...propertySummary,
            id: checkoutResponse.data.propertyId,
          };
          const coverage = buildCoverageSnapshot({
            coverageId: checkoutResponse.data.coverageId,
            property: finalizedProperty,
            userId: currentUserId,
            planCode: selectedPlan,
            settledAt,
          });

          finalizeSuccessfulRegistration('Your property has been registered successfully.', {
            artifacts: buildArtifactsSnapshot({
              checkoutSessionId: checkoutResponse.data.checkoutSessionId,
              property: finalizedProperty,
              coverage,
              settledAt,
            }),
          });
          return;
        }

        if (checkoutResponse.data.mode === 'wallet') {
          const settledAt = new Date().toISOString();
          const finalizedProperty = {
            ...propertySummary,
            id: checkoutResponse.data.propertyId,
          };
          const coverage = buildCoverageSnapshot({
            coverageId: checkoutResponse.data.coverageId,
            property: finalizedProperty,
            userId: currentUserId,
            planCode: selectedPlan,
            settledAt,
          });
          const billingReceipt = checkoutResponse.data.receiptNumber
            ? decorateBillingReceiptSnapshot(
                {
                  id: `receipt_${checkoutResponse.data.receiptNumber}`,
                  receiptNumber: checkoutResponse.data.receiptNumber,
                  coverageId: coverage.id,
                  checkoutSessionId: checkoutResponse.data.checkoutSessionId,
                  paymentEventLogId: null,
                  userId: currentUserId,
                  propertyId: finalizedProperty.id,
                  reference: null,
                  planCode: selectedPlan,
                  planName: selectedPlanDetails.name,
                  amountKobo: selectedPlanDetails.priceKobo,
                  currency: 'USD',
                  startsAt: settledAt,
                  expiresAt: coverage.expiresAt,
                  issuedAt: settledAt,
                  createdAt: settledAt,
                  updatedAt: settledAt,
                  transactionStatus: 'Confirmed',
                },
                finalizedProperty,
                coverage,
              )
            : null;

          finalizeSuccessfulRegistration(
            `${formatWalletCredits(checkoutResponse.data.debitedCredits)} was used from your Catcher Wallet and your property is now registered.`,
            {
              artifacts: buildArtifactsSnapshot({
                checkoutSessionId: checkoutResponse.data.checkoutSessionId,
                property: finalizedProperty,
                coverage,
                billingReceipt,
                settledAt,
              }),
            },
          );
          return;
        }

        setPaymentUrl(checkoutResponse.data.authorizationUrl);
        setPaymentRef(checkoutResponse.data.reference);
        setPaymentOutcome(null);
        setPaymentOutcomeMessage(null);
        setPaymentVerified(false);
        setPaymentVisible(true);
        setRegistrationInProgress(false);

        AsyncStorage.setItem(
          PENDING_PAYMENT_KEY,
          JSON.stringify({
            reference: checkoutResponse.data.reference,
            checkoutSessionId: checkoutResponse.data.checkoutSessionId,
            planCode: selectedPlan,
            amount: selectedPlanDetails.priceKobo,
            ts: Date.now(),
            property: propertySummary,
          } satisfies PendingPaymentSnapshot)
        ).catch(() => {});
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to start property checkout right now. Please try again.';
        Alert.alert('Checkout Failed', message);
        setRegistrationInProgress(false);
      } finally {
        setSubmitting(false);
      }
    },
    [
      finalizeSuccessfulRegistration,
      getToken,
      selectedPlan,
      selectedPaymentMethod,
      selectedPlanDetails.priceKobo,
      selectedPlanDetails.name,
      currentUserId,
      setValue,
      submitting,
      registrationInProgress,
      startCheckout,
    ]
  );

  // Payment completion handler
  const handlePaymentCompleted = useCallback(
    async (url: string) => {
      const urlOutcome = inferPaymentUrlOutcome(url);
      debugPaymentFlow('callback-received', {
        url,
        urlOutcome,
        paymentRef: paymentRef ?? null,
      });

      if (urlOutcome === 'cancelled') {
        AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        setPaymentOutcome('cancelled');
        setPaymentOutcomeMessage('This checkout was cancelled. No charges were made.');
        return;
      }

      if (!paymentRef) {
        return;
      }

      try {
        setPaymentOutcome(null);
        setPaymentOutcomeMessage(null);
        const verification = await verifyCheckout(paymentRef);
        debugPaymentFlow('verify-response', {
          paymentRef,
          outcome: verification.data?.outcome ?? null,
          message: verification.data?.message ?? verification.message ?? null,
          status: verification.status,
        });

        if (verification.data?.outcome === 'completed') {
          const artifacts = buildArtifactsFromVerification(verification.data, buildPropertySummaryFromForm(), selectedPlan);
          setPaymentVerified(true);
          setPaymentOutcome('completed');
          setPaymentOutcomeMessage('Payment confirmed and your property has been registered.');
          setTimeout(() => {
            finalizeSuccessfulRegistration('Payment confirmed and your property has been registered.', {
              showAlert: false,
              artifacts,
            });
          }, 1200);
          return;
        }

        if (verification.data?.outcome === 'pending') {
          setPaymentOutcome('pending');
          setPaymentOutcomeMessage(
            verification.data.message || 'Your payment is still being confirmed. The webhook will keep updating it.'
          );
          return;
        }

        if (verification.data?.outcome === 'review') {
          setPaymentOutcome('review');
          setPaymentOutcomeMessage(
            verification.data.message || 'Your payment needs additional review. We will keep checking in the background.'
          );
          return;
        }

        const unresolvedPaymentMessage = verification.data?.message || verification.message || 'We could not confirm this payment.';
        if (unresolvedPaymentMessage.toLowerCase().includes('abandoned') && urlOutcome !== 'cancelled') {
          setPaymentOutcome('pending');
          setPaymentOutcomeMessage(
            'We are still waiting for Paystack to finish confirming this payment. If you completed the charge, please wait a moment and try again.'
          );
          return;
        }

        AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        setPaymentOutcome('failed');
        setPaymentOutcomeMessage(unresolvedPaymentMessage);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'We could not verify the payment right now.';
        debugPaymentFlow('verify-error', {
          paymentRef: paymentRef ?? null,
          message,
        });
        setPaymentOutcome(urlOutcome === 'review' ? 'review' : 'pending');
        setPaymentOutcomeMessage(message);
      }
    },
    [buildArtifactsFromVerification, buildPropertySummaryFromForm, finalizeSuccessfulRegistration, paymentRef, selectedPlan, verifyCheckout]
  );

  // Recover pending payment on mount/resume
  useEffect(() => {
    let mounted = true;

    const recover = async () => {
      try {
        const pendingRaw = await AsyncStorage.getItem(PENDING_PAYMENT_KEY);
        if (!pendingRaw) return;

        const pending = JSON.parse(pendingRaw || '{}') as Partial<PendingPaymentSnapshot>;
        const ref: string | undefined = pending?.reference;
        if (!ref) return;

        // Verify silently
        const verification = await verifyCheckout(ref);
        debugPaymentFlow('recover-verify-response', {
          paymentRef: ref,
          outcome: verification.data?.outcome ?? null,
          message: verification.data?.message ?? verification.message ?? null,
          status: verification.status,
        });
        if (!mounted) return;

        if (verification.data?.outcome === 'completed') {
          setPaymentRef(ref);
          setPaymentVerified(true);
          finalizeSuccessfulRegistration('Payment confirmed and your property has been registered.', {
            artifacts: buildArtifactsFromVerification(
              verification.data,
              pending.property,
              pending.planCode,
            ),
          });
        }

        if (verification.data?.outcome === 'pending') {
          setPaymentOutcome('pending');
          setPaymentOutcomeMessage(
            verification.data.message || 'Your payment is still being confirmed. We will keep checking automatically.'
          );
        }

        if (verification.data?.outcome === 'review') {
          setPaymentOutcome('review');
          setPaymentOutcomeMessage(
            verification.data.message || 'Your payment is under review. We will keep checking automatically.'
          );
        }

        if (verification.data?.outcome === 'failed') {
          const failedMessage = verification.data.message || 'This payment was not completed.';

          if (failedMessage.toLowerCase().includes('abandoned')) {
            setPaymentOutcome('pending');
            setPaymentOutcomeMessage(
              'We are still waiting for Paystack to finish confirming this payment. If you completed the charge, please wait a moment and try again.'
            );
          } else {
            setPaymentOutcome('failed');
            setPaymentOutcomeMessage(failedMessage);
            AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
          }
        }

        if (verification.data?.outcome === 'not_found') {
          AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
        }
      } catch {
        // noop
      }
    };

    recover();

    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') recover();
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [buildArtifactsFromVerification, finalizeSuccessfulRegistration, verifyCheckout]);

  const reviewSubmitHandler = handleSubmit((vals) => submitRegistration(vals));

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 0:
        return (
          <Animated.View key="step-0" entering={FadeIn} exiting={FadeOut}>
            <Controller
              control={control}
              name="name"
              rules={{ required: 'Item name is required', minLength: { value: 2, message: 'Too short' } }}
              render={({ field: { onChange, onBlur, value } }) => (
                <PremiumInput
                  label="Item Name"
                  icon="cube-outline"
                  placeholder="MacBook Pro 14-inch"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.name?.message}
                  required
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            <Controller
              control={control}
              name="serial"
              rules={{
                required: 'Serial number is required',
                minLength: { value: 4, message: 'At least 4 characters' },
                maxLength: { value: 40, message: 'Max 40 characters' },
                pattern: { value: /^[A-Z0-9-]*$/, message: 'Only letters, numbers, and hyphens' },
              }}
              render={({ field: { value } }) => (
                <PremiumInput
                  label="Serial Number"
                  icon="barcode-outline"
                  placeholder="XXXX-YYYY-ZZZZ"
                  value={value}
                  onChangeText={handleSerialChange}
                  error={errors.serial?.message}
                  required
                  autoCapitalize="characters"
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            <Animated.View
              entering={FadeInDown.delay(200)}
              className="rounded-2xl overflow-hidden mt-2"
            >
              <BlurView
                intensity={theme === 'dark' ? 20 : 40}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={{ padding: 16, borderRadius: 16 }}
              >
                <View className="flex-row items-center">
                  <Ionicons name="information-circle" size={18} color={colors.primary} />
                  <Text className="text-xs text-muted-foreground ml-2 flex-1">
                    The serial number uniquely identifies your item. Find it on the device, packaging,
                    or receipt.
                  </Text>
                </View>
              </BlurView>
            </Animated.View>
          </Animated.View>
        );

      case 1:
        return (
          <Animated.View key="step-1" entering={FadeIn} exiting={FadeOut}>
            <Text className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
              Category
            </Text>
            <View className="flex-row flex-wrap mb-6">
              {CATEGORIES.map((cat, index) => (
                <CategoryChip
                  key={cat}
                  label={cat}
                  selected={category === cat}
                  onPress={() => setValue('category', cat as FormValues['category'])}
                  icon={categoryIcons[cat]}
                  delay={index * 60}
                />
              ))}
            </View>

            <Text className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
              Current Status
            </Text>
            <StatusSelector
              value={status}
              onChange={(val) => setValue('status', val as FormValues['status'])}
              theme={theme}
            />
          </Animated.View>
        );

      case 2:
        return (
          <Animated.View key="step-2" entering={FadeIn} exiting={FadeOut}>
            <Controller
              control={control}
              name="description"
              rules={{ maxLength: { value: 600, message: 'Max 600 characters' } }}
              render={({ field: { value, onChange } }) => (
                <PremiumInput
                  label="Description"
                  icon="document-text-outline"
                  placeholder="Add any details that would help identify this item..."
                  value={value}
                  onChangeText={onChange}
                  error={errors.description?.message}
                  multiline
                  maxLength={600}
                  characterCount
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            <Text className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
              Photos
            </Text>
            <ImagePickerCard
              images={formValues.images ?? []}
              onPickImages={pickImages}
              onRemoveImage={removeImage}
              theme={theme}
              colors={colors}
            />
          </Animated.View>
        );

      case 3:
        return (
          <Animated.View key="step-3" entering={FadeIn} exiting={FadeOut}>
            <Controller
              control={control}
              name="owner"
              render={({ field: { value, onChange } }) => (
                <PremiumInput
                  label="Owner Name"
                  icon="person-outline"
                  placeholder="John Doe"
                  value={value}
                  onChangeText={onChange}
                  autoCapitalize="words"
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              rules={{
                maxLength: { value: 120, message: 'Too long' },
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Invalid email format',
                },
              }}
              render={({ field: { value, onChange } }) => (
                <PremiumInput
                  label="Email Address"
                  icon="mail-outline"
                  placeholder="john@example.com"
                  value={value}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { value, onChange } }) => (
                <PremiumInput
                  label="Phone Number"
                  icon="call-outline"
                  placeholder="+234 xxx xxx xxxx"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="phone-pad"
                  colors={colors}
                  theme={theme}
                />
              )}
            />

            {!formValues.email?.includes('@') && (
              <Animated.View entering={FadeInDown} className="rounded-2xl overflow-hidden mt-2">
                <LinearGradient
                  colors={['rgba(245, 158, 11, 0.1)', 'rgba(245, 158, 11, 0.05)']}
                  style={{ padding: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.3)' }}
                >
                  <View className="flex-row items-center">
                    <Ionicons name="warning" size={16} color="#f59e0b" />
                    <Text className="text-xs text-amber-600 ml-2 flex-1">
                      Adding an email helps with payment receipts and recovery support, but checkout will use your signed-in account.
                    </Text>
                  </View>
                </LinearGradient>
              </Animated.View>
            )}
          </Animated.View>
        );

      case 4:
        return (
          <Animated.View key="step-4" entering={FadeIn} exiting={FadeOut}>
            <Animated.View
              entering={FadeInDown.springify()}
              className="rounded-2xl overflow-hidden border border-border/30"
            >
              <BlurView
                intensity={theme === 'dark' ? 20 : 40}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={{ padding: 16, borderRadius: 16 }}
              >
                <Text className="text-base font-semibold text-foreground mb-2">
                  Registration Summary
                </Text>

                <ReviewRow label="Item Name" value={formValues.name} icon="cube-outline" delay={50} />
                <ReviewRow
                  label="Serial Number"
                  value={formValues.serial}
                  icon="barcode-outline"
                  delay={100}
                />
                <ReviewRow
                  label="Category"
                  value={formValues.category}
                  icon="grid-outline"
                  delay={150}
                />
                <ReviewRow
                  label="Status"
                  value={formValues.status.charAt(0).toUpperCase() + formValues.status.slice(1)}
                  icon="shield-outline"
                  delay={200}
                />
                <ReviewRow
                  label="Plan"
                  value={`${selectedPlanDetails.name} • ${formatPlanPrice(selectedPlanDetails.priceKobo, usdRateSnapshot)}`}
                  icon="card-outline"
                  delay={225}
                />
                {selectedPlan !== 'free' ? (
                  <ReviewRow
                    label="Payment"
                    value={
                      selectedPaymentMethod === 'wallet'
                        ? `Catcher Security Credit • ${formatWalletCredits(walletCreditCost)}`
                        : `Cash / Paystack • ${formatPlanPrice(selectedPlanDetails.priceKobo, usdRateSnapshot)} • ${formatPlanCheckoutNote(selectedPlanDetails.priceKobo)}`
                    }
                    icon={selectedPaymentMethod === 'wallet' ? 'wallet-outline' : 'cash-outline'}
                    delay={235}
                  />
                ) : null}
                <ReviewRow label="Owner" value={formValues.owner} icon="person-outline" delay={250} />
                <ReviewRow label="Email" value={formValues.email} icon="mail-outline" delay={300} />
                <ReviewRow label="Phone" value={formValues.phone} icon="call-outline" delay={350} />
                <ReviewRow
                  label="Images"
                  value={`${formValues.images?.length ?? 0} photos`}
                  icon="images-outline"
                  delay={400}
                />
              </BlurView>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(200)} className="mt-4">
              <Text className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Choose A Plan
              </Text>
              {(['free', 'monthly', 'yearly'] as PropertyPlanCode[]).map((planCode) => (
                <PlanOptionCard
                  key={planCode}
                  code={planCode}
                  selected={selectedPlan === planCode}
                  onPress={() => setSelectedPlan(planCode)}
                  usdRateSnapshot={usdRateSnapshot}
                />
              ))}
            </Animated.View>

            <PaymentCard
              selectedPlan={selectedPlan}
              selectedPaymentMethod={selectedPaymentMethod}
              onSelectPaymentMethod={setSelectedPaymentMethod}
              walletAvailableCredits={walletAvailableCredits}
              walletCreditCost={walletCreditCost}
              walletCreditsShortfall={walletCreditsShortfall}
              isWalletLoading={isWalletSummaryLoading}
              theme={theme}
              colors={colors}
              usdRateSnapshot={usdRateSnapshot}
            />
          </Animated.View>
        );

      default:
        return null;
    }
  };

  const isProcessing = submitting || isStartingCheckout || isVerifyPay;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <ScrollView
        ref={scrollViewRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}
      >
        {/* Header */}
        <Animated.View entering={FadeIn} className="pt-4 pb-2">
          <View className="flex-row items-center justify-between mb-2">
            <View>
              <Text className="text-2xl font-bold text-foreground">Register Item</Text>
              <Text className="text-sm text-muted-foreground mt-1">
                Step {step + 1} of 5 • {STEPS[step].title}
              </Text>
            </View>
            <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center">
              <Ionicons name={STEPS[step].icon} size={24} color={colors.primary} />
            </View>
          </View>

          {/* Progress Bar */}
          <View className="mt-4 mb-2">
            <AnimatedProgressBar step={step} total={5} />
          </View>

          {/* Step Indicator */}
          <StepIndicator step={step} total={5} colors={colors} />
        </Animated.View>

        {/* Plan Banner */}
        {step < 4 && (
          <Animated.View entering={FadeInDown} className="mb-5">
            <LinearGradient
              colors={
                selectedPlan === 'free'
                  ? ['rgba(16, 185, 129, 0.1)', 'rgba(5, 150, 105, 0.05)']
                  : theme === 'dark'
                    ? ['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']
                    : ['rgba(99, 102, 241, 0.08)', 'rgba(139, 92, 246, 0.03)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                padding: 14,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor:
                  selectedPlan === 'free' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.2)',
              }}
            >
              <View
                className={`w-8 h-8 rounded-xl items-center justify-center mr-3 ${
                  selectedPlan === 'free' ? 'bg-emerald-500/20' : 'bg-primary/20'
                }`}
              >
                <Ionicons
                  name={selectedPlan === 'free' ? 'sparkles' : 'card'}
                  size={16}
                  color={selectedPlan === 'free' ? '#10b981' : colors.primary}
                />
              </View>
              <View className="flex-1">
                <Text className={`text-xs font-semibold ${selectedPlan === 'free' ? 'text-emerald-600' : 'text-primary'}`}>
                  Selected Plan: {selectedPlanDetails.name} • {formatPlanPrice(selectedPlanDetails.priceKobo, usdRateSnapshot)}
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  {step === 4
                    ? 'Review and continue with this plan'
                    : 'You can change your plan on the review step'}
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Step Content */}
        {renderStepContent()}
      </ScrollView>

      {/* Fixed Navigation Footer */}
      <View className="absolute bottom-0 left-0 right-0 px-5 pb-6 pt-4 bg-background border-t border-border/30">
        <NavigationButtons
          step={step}
          canProceed={nextEnabled}
          submitting={isProcessing}
          onBack={() => go(-1)}
          onNext={() => go(1)}
          onSubmit={reviewSubmitHandler}
          selectedPlan={selectedPlan}
          selectedPaymentMethod={selectedPaymentMethod}
        />
      </View>

      {/* Loading Overlay */}
      {isProcessing && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          className="absolute inset-0 bg-background/80 items-center justify-center"
        >
          <BlurView
            intensity={20}
            tint={theme === 'dark' ? 'dark' : 'light'}
            style={{
              padding: 32,
              borderRadius: 24,
              alignItems: 'center',
            }}
          >
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="text-sm text-muted-foreground mt-4">Processing...</Text>
          </BlurView>
        </Animated.View>
      )}

      {/* Payment Sheet */}
      <PaystackSheet
        visible={paymentVisible}
        authorizationUrl={paymentUrl}
        meta={{
          email: formValues.email || currentUserData?.data?.user?.email || undefined,
          phone: formValues.phone || undefined,
          amount: selectedPlanDetails.priceKobo,
          usdDisplay:
            selectedPlanDetails.priceKobo > 0
              ? formatApproxPlanPriceFromNgnKobo(selectedPlanDetails.priceKobo, usdRateSnapshot)
              : undefined,
        }}
        success={paymentVerified}
        outcome={paymentOutcome}
        outcomeMessage={paymentOutcomeMessage}
        onClose={() => setPaymentVisible(false)}
        onCompleted={handlePaymentCompleted}
      />
    </KeyboardAvoidingView>
  );
};

export default RegisterItemWizard;














