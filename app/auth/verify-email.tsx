import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { AuthShell } from '@/components/auth/AuthShell';
import { CodeInput } from '@/components/auth/CodeInput';
import { Banner, Button, Text } from '@/components/ui';
import {
  useResendOtp,
  useResendSignInOtp,
  useVerifyOtp,
  useVerifySignInOtp,
} from '@/services/auth-hooks';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_S = 30;

export default function VerifyEmail() {
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();
  const mode = params.mode === 'sign-in' ? 'sign-in' : 'sign-up';
  const email = params.email ?? '';

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_S);

  const verifySignUp = useVerifyOtp();
  const verifySignIn = useVerifySignInOtp();
  const resendSignUp = useResendOtp();
  const resendSignIn = useResendSignInOtp();
  const verify = mode === 'sign-in' ? verifySignIn : verifySignUp;
  const resend = mode === 'sign-in' ? resendSignIn : resendSignUp;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async (value = code) => {
    if (value.length !== CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits from the email.`);
      return;
    }
    setError(null);
    try {
      await verify.mutateAsync({ email, otp: value });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace('/(tabs)/home');
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(err instanceof Error ? err.message : "That code didn't work. Check it and try again.");
    }
  };

  const handleResend = async () => {
    setError(null);
    try {
      await resend.mutateAsync({ email });
      setCode('');
      setCooldown(RESEND_COOLDOWN_S);
      setNotice(`We sent a new code to ${email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't send a new code. Try again in a moment.");
    }
  };

  return (
    <AuthShell
      dismiss="back"
      title="Check your email"
      subtitle={`Enter the ${CODE_LENGTH}-digit code we sent to ${email || 'your email'}${
        mode === 'sign-in' ? ' to finish signing in.' : ' to verify your account.'
      }`}
    >
      <CodeInput
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(null);
          setNotice(null);
        }}
        onComplete={handleVerify}
        error={!!error}
      />
      {error ? (
        <Text variant="footnote" tone="destructive" className="mb-2" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      {notice ? <Banner tone="success" title={notice} className="mt-3" /> : null}

      <View className="mt-6">
        <Button label="Verify" size="lg" fullWidth loading={verify.isPending} onPress={() => handleVerify()} />
      </View>

      <View className="mt-5 flex-row items-center justify-center">
        <Text variant="callout" tone="muted">
          Didn't get it?{' '}
        </Text>
        {cooldown > 0 ? (
          <Text variant="callout" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
            Resend in {cooldown}s
          </Text>
        ) : (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={handleResend} disabled={resend.isPending}>
            <Text variant="callout" tone="brand" className="font-semibold">
              {resend.isPending ? 'Sending…' : 'Resend code'}
            </Text>
          </Pressable>
        )}
      </View>
    </AuthShell>
  );
}
