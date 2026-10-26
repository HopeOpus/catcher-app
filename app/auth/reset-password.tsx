import React, { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { CircleCheck, Lock, Mail } from 'lucide-react-native';
import { AuthShell } from '@/components/auth/AuthShell';
import { CodeInput } from '@/components/auth/CodeInput';
import { Banner, Button, Input, Text } from '@/components/ui';
import { useThemedColors } from '@/hooks/useThemedColors';
import { useUpdateAuthUser, useValidateResetPasswordOTP } from '@/services/auth-hooks';

const CODE_LENGTH = 6;

export default function ResetPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { colors } = useThemedColors();
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [step, setStep] = useState<'code' | 'password' | 'done'>('code');
  const [error, setError] = useState<string | null>(null);
  const confirmRef = useRef<TextInput>(null);

  const validateCode = useValidateResetPasswordOTP();
  const updatePassword = useUpdateAuthUser();

  const handleVerifyCode = async (value = code) => {
    setError(null);
    const normalized = email.trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(normalized)) return setError('Enter the email address on your account.');
    if (value.length !== CODE_LENGTH) return setError(`Enter all ${CODE_LENGTH} digits from the email.`);

    const result = await validateCode.mutateAsync({ token: value, email: normalized });
    if (result.error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(result.error.message || 'That code is invalid or has expired. Request a new one.');
      return;
    }
    setStep('password');
  };

  const handleUpdate = async () => {
    setError(null);
    if (password.length < 8) return setError('Use at least 8 characters.');
    if (password !== confirm) return setError("Passwords don't match.");

    const result: any = await updatePassword.mutateAsync({ password });
    if (result?.error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(result.error.message || "We couldn't update your password. Try again.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setStep('done');
  };

  if (step === 'done') {
    return (
      <AuthShell dismiss="back" title="Password updated" subtitle="You're signed in with your new password. Other devices have been signed out.">
        <View className="mb-8 h-16 w-16 items-center justify-center rounded-2xl bg-success/10">
          <CircleCheck size={32} color={colors.success} strokeWidth={2} />
        </View>
        <Button label="Continue to Catcher" size="lg" fullWidth onPress={() => router.replace('/(tabs)/home')} />
      </AuthShell>
    );
  }

  if (step === 'password') {
    return (
      <AuthShell dismiss="back" title="Choose a new password" subtitle="Use at least 8 characters. You'll be signed in when you save it.">
        <Input
          label="New password"
          icon={Lock}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
          }}
          placeholder="At least 8 characters"
          secureTextEntry
          autoFocus
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <Input
          ref={confirmRef}
          label="Confirm new password"
          icon={Lock}
          value={confirm}
          onChangeText={(value) => {
            setConfirm(value);
            setError(null);
          }}
          placeholder="Type it again"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={handleUpdate}
          containerClassName="mb-6"
        />
        {error ? <Banner tone="destructive" title="Password not updated" message={error} className="mb-4" /> : null}
        <Button label="Save password" size="lg" fullWidth loading={updatePassword.isPending} onPress={handleUpdate} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      dismiss="back"
      title="Enter your code"
      subtitle={params.email ? `We sent a ${CODE_LENGTH}-digit code to ${params.email}.` : 'Enter your email and the code we sent you.'}
    >
      {!params.email ? (
        <Input
          label="Email"
          icon={Mail}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
      ) : null}
      <CodeInput
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(null);
        }}
        onComplete={params.email ? handleVerifyCode : undefined}
        error={!!error}
        autoFocus={!!params.email}
      />
      {error ? (
        <Text variant="footnote" tone="destructive" className="mb-2" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View className="mt-6">
        <Button label="Continue" size="lg" fullWidth loading={validateCode.isPending} onPress={() => handleVerifyCode()} />
      </View>
    </AuthShell>
  );
}
