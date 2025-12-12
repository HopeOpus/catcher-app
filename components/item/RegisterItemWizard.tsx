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
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { useThemedColors } from '@/hooks/useThemedColors';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  interpolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';

import { CATEGORIES, STATUSES } from './register/constants';
import { uploadLocalImages } from './register/storage';
import type { FormValues, Img, WizardStep } from './register/types';
import {
  QUERY_KEYS,
  useCreateItem,
  useInitiatePayment,
  useVerifyPayment,
  useGetCredits,
  useGetPaymentConfig,
  useGetUserProfile,
  useGetCurrentUser,
} from '@/services/api-hooks';
import { Tables } from '@/types/supabase';
import { PaystackSheet } from '@/components/payments/PaystackSheet';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Storage keys
const PENDING_PAYMENT_KEY = '@catcher/pending-payment';
const PAID_PAYMENT_REF_KEY = '@catcher/paid-ref';
const PENDING_REGISTRATION_KEY = '@catcher/pending-registration';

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
  }, [step, total]);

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

// ============================================================================
// PAYMENT CARD
// ============================================================================
const PaymentCard: React.FC<{
  fee: number;
  hasCredit: boolean;
  theme: string;
  colors: any;
}> = ({ fee, hasCredit, theme, colors }) => (
  <Animated.View entering={FadeInUp.delay(300).springify()} className="mt-4">
    <LinearGradient
      colors={
        hasCredit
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
        borderColor: hasCredit ? 'rgba(16, 185, 129, 0.3)' : 'rgba(99, 102, 241, 0.2)',
      }}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <View
            className={`w-10 h-10 rounded-xl items-center justify-center ${
              hasCredit ? 'bg-emerald-500/20' : 'bg-primary/20'
            }`}
          >
            <Ionicons
              name={hasCredit ? 'checkmark-circle' : 'card'}
              size={20}
              color={hasCredit ? '#10b981' : colors.primary}
            />
          </View>
          <View className="ml-3">
            <Text className="text-sm font-semibold text-foreground">
              {hasCredit ? 'Credit Available' : 'Registration Fee'}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {hasCredit ? 'No payment required' : 'Secure payment via Paystack'}
            </Text>
          </View>
        </View>
        <View className="items-end">
          {hasCredit ? (
            <View className="px-3 py-1 rounded-full bg-emerald-500/20">
              <Text className="text-xs font-bold text-emerald-600">FREE</Text>
            </View>
          ) : (
            <Text className="text-2xl font-bold text-foreground">
              ₦{fee.toLocaleString()}
            </Text>
          )}
        </View>
      </View>

      {!hasCredit && (
        <View className="flex-row items-center mt-2 pt-3 border-t border-border/20">
          <Ionicons name="shield-checkmark" size={14} color="#10b981" />
          <Text className="text-xs text-muted-foreground ml-2">
            256-bit SSL encrypted • Instant verification
          </Text>
        </View>
      )}
    </LinearGradient>
  </Animated.View>
);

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
  hasCredit: boolean;
  fee: number;
}> = ({ step, canProceed, submitting, onBack, onNext, onSubmit, hasCredit, fee }) => {
  const scale = useSharedValue(1);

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
                  ? hasCredit
                    ? ['#059669', '#10b981']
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
                    name={hasCredit ? 'checkmark-circle' : 'card'}
                    size={20}
                    color="#ffffff"
                  />
                  <Text className="text-white font-semibold text-base ml-2">
                    {hasCredit ? 'Register Item' : `Pay ₦${fee.toLocaleString()}`}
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
  const [step, setStep] = useState<WizardStep>(0);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registrationInProgress, setRegistrationInProgress] = useState(false);

  const [paymentVisible, setPaymentVisible] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | undefined>();
  const [paymentRef, setPaymentRef] = useState<string | undefined>();
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [paidRefFromStorage, setPaidRefFromStorage] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const scrollViewRef = useRef<ScrollView>(null);

  const { mutate: createItem, isPending: isCreating } = useCreateItem();
  const { mutate: startPayment, isPending: isInitPay } = useInitiatePayment();
  const { mutate: checkPayment, isPending: isVerifyPay } = useVerifyPayment();
  const { data: credits, refetch: refetchCredits } = useGetCredits();
  const { data: payConfig } = useGetPaymentConfig();
  const { data: profileData } = useGetUserProfile();
  const { data: currentUserData } = useGetCurrentUser();

  const FEE_NGN = payConfig?.data?.fee_ngn ?? 5000;
  const FEE_KOBO = payConfig?.data?.fee_kobo ?? FEE_NGN * 100;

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

  // Prefill owner info from profile/user on mount
  const prefillAppliedRef = useRef(false);
  useEffect(() => {
    if (prefillAppliedRef.current) return;

    const profile = profileData?.data;
    const user = currentUserData?.data?.user;

    if (profile || user) {
      // Only prefill if fields are empty (don't overwrite user input)
      const currentValues = getValues();

      // Prefill owner name from profile display_name
      if (!currentValues.owner && profile?.display_name) {
        setValue('owner', profile.display_name, { shouldDirty: false });
      }

      // Prefill email from auth user
      if (!currentValues.email && user?.email) {
        setValue('email', user.email, { shouldDirty: false });
      }

      // Prefill phone from next_of_kin_phone (as a fallback contact)
      if (!currentValues.phone && profile?.next_of_kin_phone) {
        setValue('phone', profile.next_of_kin_phone, { shouldDirty: false });
      }

      prefillAppliedRef.current = true;
    }
  }, [profileData, currentUserData, setValue, getValues]);

  // Validation per step
  const nextEnabled = useMemo(() => {
    if (step === 0) return !!name.trim() && !!serial.trim() && serial.trim().length >= 4;
    if (step === 1) return !!category && !!status;
    if (step === 4) return !!name.trim() && !!serial.trim();
    return true;
  }, [step, name, serial, category, status]);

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

  // Credit check
  const availableCredits = credits?.data?.available ?? 0;
  const hasCredit = availableCredits > 0;

  // Payment launch
  const launchPayment = useCallback(
    (email: string) => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        Alert.alert('Invalid Email', 'Please provide a valid email address in the Contact step.');
        return;
      }

      // Store the form data before launching payment to prevent double submissions
      const currentValues = getValues();
      AsyncStorage.setItem(
        PENDING_REGISTRATION_KEY,
        JSON.stringify({
          values: currentValues,
          ts: Date.now(),
        })
      ).catch(() => {});

      startPayment(email, {
        onSuccess: (resp) => {
          if (!resp?.data) {
            Alert.alert('Payment init failed', resp?.message || 'Unable to start payment');
            return;
          }
          setPaymentUrl(resp.data.authorization_url);
          setPaymentRef(resp.data.reference);
          setPaymentVisible(true);

          AsyncStorage.setItem(
            PENDING_PAYMENT_KEY,
            JSON.stringify({
              reference: resp.data.reference,
              email,
              amount: resp.data.amount,
              ts: Date.now(),
            })
          ).catch(() => {});
        },
        onError: (err) => {
          const msg = err instanceof Error ? err.message : 'Unable to start payment';
          Alert.alert('Payment init failed', msg);
        },
      });
    },
    [startPayment, getValues]
  );

  // Submit registration
  const submitRegistration = useCallback(
    async (values: FormValues, skipPaymentCheck?: boolean) => {
      // Prevent double submissions
      if (submitting || registrationInProgress) {
        console.log('Registration already in progress, skipping');
        return;
      }

      setSubmitting(true);
      setRegistrationInProgress(true);

      try {
        // Always refresh credits from server
        const latest = await refetchCredits();
        const serverCredits = latest?.data?.data?.available ?? 0;
        const hasServerCredit = serverCredits > 0;

        if (!skipPaymentCheck && !hasServerCredit) {
          const email = values.email?.includes('@') ? values.email : undefined;
          if (!email) {
            Alert.alert(
              'Email required',
              'Provide an email address in Contact step to continue to payment.'
            );
            setSubmitting(false);
            setRegistrationInProgress(false);
            return;
          }
          launchPayment(email);
          setSubmitting(false);
          setRegistrationInProgress(false);
          return;
        }

        // Upload images
        const processedImages = await uploadLocalImages(values.images ?? []);
        setValue('images', processedImages, { shouldDirty: true });

        const payload: Partial<Tables<'items'>> = {
          name: values.name.trim(),
          serial_number: values.serial.trim(),
          category: values.category,
          status: values.status,
          description: values.description.trim() || null,
          owner: values.owner.trim() || null,
          email: values.email.trim() || null,
          phone: values.phone.trim() || null,
          images: processedImages.map((img) => img.uri),
          fee: FEE_NGN,
        };

        createItem(payload, {
          onSuccess: (data) => {
            if (data.error) {
              Alert.alert('Registration Failed', data?.message);
              setRegistrationInProgress(false);
              return;
            }

            Alert.alert('Success!', 'Your item has been registered successfully.', [
              { text: 'OK', onPress: () => {} },
            ]);

            // Clear everything
            reset({ ...defaultValues, category: values.category, status: values.status });
            setImgUrlInput('');
            setStep(0);
            AsyncStorage.removeItem(PAID_PAYMENT_REF_KEY).catch(() => {});
            AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
            AsyncStorage.removeItem(PENDING_REGISTRATION_KEY).catch(() => {});
            setPaidRefFromStorage(null);
            setPaymentVerified(false);
            setRegistrationInProgress(false);
            prefillAppliedRef.current = false; // Allow prefill again for next registration

            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getCredits] });
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getItemsAnalytics] });
          },
          onError: (error) => {
            const message =
              error instanceof Error
                ? error.message
                : 'Unable to register item right now. Please try again.';
            Alert.alert('Registration Failed', message);
            setRegistrationInProgress(false);
          },
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to upload images right now. Please try again.';
        Alert.alert('Upload Failed', message);
        setRegistrationInProgress(false);
      } finally {
        setSubmitting(false);
        setPaymentVisible(false);
      }
    },
    [
      reset,
      setValue,
      submitting,
      registrationInProgress,
      createItem,
      launchPayment,
      refetchCredits,
      FEE_NGN,
      queryClient,
    ]
  );

  // Payment completion handler
  const handlePaymentCompleted = useCallback(
    (url: string) => {
      if (!paymentRef || registrationInProgress) return;

      checkPayment(paymentRef, {
        onSuccess: (resp) => {
          if (resp?.data?.verified) {
            setPaymentVerified(true);
            AsyncStorage.setItem(PAID_PAYMENT_REF_KEY, paymentRef).catch(() => {});
            AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
            setPaidRefFromStorage(paymentRef);

            // Refresh credits and submit
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getCredits] });
            submitRegistration(formValues, true);
          }
        },
      });
    },
    [paymentRef, checkPayment, formValues, submitRegistration, registrationInProgress, queryClient]
  );

  // Recover pending payment on mount/resume
  useEffect(() => {
    let mounted = true;

    const recover = async () => {
      try {
        const paidRef = await AsyncStorage.getItem(PAID_PAYMENT_REF_KEY);
        if (!mounted) return;
        if (paidRef) setPaidRefFromStorage(paidRef);

        const pendingRaw = await AsyncStorage.getItem(PENDING_PAYMENT_KEY);
        if (!pendingRaw) return;

        const pending = JSON.parse(pendingRaw || '{}');
        const ref: string | undefined = pending?.reference;
        if (!ref) return;

        // Verify silently
        checkPayment(ref, {
          onSuccess: (resp) => {
            if (!mounted) return;
            if (resp?.data?.verified) {
              setPaymentVerified(true);
              AsyncStorage.setItem(PAID_PAYMENT_REF_KEY, ref).catch(() => {});
              AsyncStorage.removeItem(PENDING_PAYMENT_KEY).catch(() => {});
              setPaidRefFromStorage(ref);
              queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getCredits] });
            }
          },
        });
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
  }, [checkPayment, queryClient]);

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
                      A valid email is required for payment processing.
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

            <PaymentCard fee={FEE_NGN} hasCredit={hasCredit} theme={theme} colors={colors} />
          </Animated.View>
        );

      default:
        return null;
    }
  };

  const isProcessing = submitting || isInitPay || isVerifyPay || isCreating;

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

        {/* Fee Banner */}
        {!hasCredit && step < 4 && (
          <Animated.View entering={FadeInDown} className="mb-5">
            <LinearGradient
              colors={
                theme === 'dark'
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
                borderColor: 'rgba(99, 102, 241, 0.2)',
              }}
            >
              <View className="w-8 h-8 rounded-xl bg-primary/20 items-center justify-center mr-3">
                <Ionicons name="card" size={16} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-primary">
                  Registration Fee: ₦{FEE_NGN.toLocaleString()}
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  Secure payment via Paystack
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Credit Banner */}
        {hasCredit && (
          <Animated.View entering={FadeInDown} className="mb-5">
            <LinearGradient
              colors={['rgba(16, 185, 129, 0.1)', 'rgba(5, 150, 105, 0.05)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                padding: 14,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(16, 185, 129, 0.3)',
              }}
            >
              <View className="w-8 h-8 rounded-xl bg-emerald-500/20 items-center justify-center mr-3">
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-emerald-600">
                  {availableCredits} Credit{availableCredits > 1 ? 's' : ''} Available
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  No payment required for this registration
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
          hasCredit={hasCredit}
          fee={FEE_NGN}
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
        meta={{ email: formValues.email, phone: formValues.phone, amount: FEE_KOBO }}
        success={paymentVerified}
        onClose={() => setPaymentVisible(false)}
        onCompleted={handlePaymentCompleted}
      />
    </KeyboardAvoidingView>
  );
};

export default RegisterItemWizard;
