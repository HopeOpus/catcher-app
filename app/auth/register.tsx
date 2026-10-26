import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Gift, IdCard, Lock, Mail, Phone, User, Users } from 'lucide-react-native';
import { AuthShell } from '@/components/auth/AuthShell';
import { Banner, Button, Input, Text } from '@/components/ui';
import { useSession } from '@/contexts/session-context';
import { useSignUp } from '@/services/auth-hooks';
import { cn } from '@/lib/utils';

type Form = {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  nin: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
};

type Errors = Partial<Record<keyof Form, string>>;

const EMPTY: Form = {
  displayName: '',
  email: '',
  password: '',
  confirmPassword: '',
  nin: '',
  nextOfKinName: '',
  nextOfKinPhone: '',
};

function StepIndicator({ step }: { step: 1 | 2 }) {
  return (
    <View className="mb-6 flex-row items-center" style={{ gap: 8 }} accessibilityLabel={`Step ${step} of 2`}>
      {[1, 2].map((index) => (
        <View key={index} className={cn('h-1.5 flex-1 rounded-full', index <= step ? 'bg-brand' : 'bg-input')} />
      ))}
    </View>
  );
}

export default function Register() {
  const params = useLocalSearchParams<{ ref?: string | string[] }>();
  const { pendingReferralCode, setPendingReferralCode } = useSession();
  const [form, setForm] = useState<Form>(EMPTY);
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<Errors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const { mutateAsync: signUp, isPending } = useSignUp();

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  useEffect(() => {
    const code = Array.isArray(params.ref) ? params.ref[0] : params.ref;
    if (code) void setPendingReferralCode(code);
  }, [params.ref, setPendingReferralCode]);

  const update = (field: keyof Form) => (value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    setAuthError(null);
  };

  const fail = (next: Errors) => {
    setErrors(next);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  };

  const handleContinue = () => {
    const next: Errors = {};
    if (form.displayName.trim().length < 2) next.displayName = 'Enter the name you want on your records.';
    if (!/\S+@\S+\.\S+/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords don't match.";
    if (Object.keys(next).length) return fail(next);
    setErrors({});
    setStep(2);
  };

  const handleRegister = async () => {
    const next: Errors = {};
    const ninDigits = form.nin.replace(/\D/g, '');
    const kinPhoneDigits = form.nextOfKinPhone.replace(/\D/g, '');
    if (ninDigits && ninDigits.length !== 11) next.nin = 'A NIN is exactly 11 digits.';
    if (kinPhoneDigits && (kinPhoneDigits.length < 10 || kinPhoneDigits.length > 15)) {
      next.nextOfKinPhone = 'Enter a phone number with 10 to 15 digits.';
    }
    if (Object.keys(next).length) return fail(next);

    const email = form.email.trim().toLowerCase();
    setAuthError(null);

    try {
      const response: any = await signUp({
        email,
        password: form.password,
        metadata: {
          display_name: form.displayName.trim(),
          nin: ninDigits,
          next_of_kin_name: form.nextOfKinName.trim(),
          next_of_kin_phone: kinPhoneDigits,
        },
      });

      if (response?.error) {
        throw new Error(response.error?.message ?? "We couldn't create your account.");
      }

      if (response?.status === 'complete') {
        router.replace('/(tabs)/home');
        return;
      }

      router.push({ pathname: '/auth/verify-email', params: { email } });
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setAuthError(error instanceof Error ? error.message : "We couldn't create your account. Try again in a moment.");
    }
  };

  const footer =
    step === 1 ? (
      <View className="flex-row items-center justify-center">
        <Text variant="callout" tone="muted">
          Already have an account?{' '}
        </Text>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.replace('/auth/login')}>
          <Text variant="callout" tone="brand" className="font-semibold">
            Sign in
          </Text>
        </Pressable>
      </View>
    ) : undefined;

  return (
    <AuthShell
      title={step === 1 ? 'Create your account' : 'Ownership details'}
      subtitle={
        step === 1
          ? 'Your account holds the ownership records for everything you register.'
          : 'Optional, but these help verify you as the owner and reach someone you trust if an item is stolen.'
      }
      footer={footer}
    >
      <StepIndicator step={step} />

      {pendingReferralCode && step === 1 ? (
        <Banner
          tone="success"
          icon={Gift}
          title={`Referral code ${pendingReferralCode} applied`}
          message="Your referrer earns credit once you register your first property."
          className="mb-5"
        />
      ) : null}

      {step === 1 ? (
        <>
          <Input
            label="Full name"
            icon={User}
            value={form.displayName}
            onChangeText={update('displayName')}
            placeholder="As it should appear on your records"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            error={errors.displayName}
          />
          <Input
            ref={emailRef}
            label="Email"
            icon={Mail}
            value={form.email}
            onChangeText={update('email')}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={errors.email}
          />
          <Input
            ref={passwordRef}
            label="Password"
            icon={Lock}
            value={form.password}
            onChangeText={update('password')}
            placeholder="At least 8 characters"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
            error={errors.password}
          />
          <Input
            ref={confirmRef}
            label="Confirm password"
            icon={Lock}
            value={form.confirmPassword}
            onChangeText={update('confirmPassword')}
            placeholder="Type it again"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={handleContinue}
            error={errors.confirmPassword}
            containerClassName="mb-6"
          />
          <Button label="Continue" size="lg" fullWidth onPress={handleContinue} />
        </>
      ) : (
        <>
          <Input
            label="National Identification Number (NIN)"
            icon={IdCard}
            value={form.nin}
            onChangeText={(value) => update('nin')(value.replace(/\D/g, '').slice(0, 11))}
            placeholder="11 digits"
            keyboardType="number-pad"
            error={errors.nin}
          />
          <Input
            label="Next of kin"
            icon={Users}
            value={form.nextOfKinName}
            onChangeText={update('nextOfKinName')}
            placeholder="Full name"
            autoComplete="off"
          />
          <Input
            label="Next of kin phone"
            icon={Phone}
            value={form.nextOfKinPhone}
            onChangeText={update('nextOfKinPhone')}
            placeholder="0801 234 5678"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            error={errors.nextOfKinPhone}
            containerClassName="mb-6"
          />

          {authError ? <Banner tone="destructive" title="Account not created" message={authError} className="mb-4" /> : null}

          <View style={{ gap: 10 }}>
            <Button label="Create account" size="lg" fullWidth loading={isPending} onPress={handleRegister} />
            <Button
              label="Back"
              size="lg"
              variant="ghost"
              fullWidth
              disabled={isPending}
              onPress={() => {
                setErrors({});
                setStep(1);
              }}
            />
          </View>
        </>
      )}
    </AuthShell>
  );
}
