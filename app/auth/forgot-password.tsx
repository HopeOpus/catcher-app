import React, { useState } from 'react';
import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { AuthShell } from '@/components/auth/AuthShell';
import { Banner, Button, Input } from '@/components/ui';
import { useRequestPasswordResetOTP } from '@/services/auth-hooks';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const { mutateAsync: requestReset, isPending } = useRequestPasswordResetOTP();

  const handleSubmit = async () => {
    setRequestError(null);
    const normalized = email.trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(normalized)) {
      setError('Enter the email address on your account.');
      return;
    }

    try {
      await requestReset(normalized);
      router.replace({ pathname: '/auth/reset-password', params: { email: normalized } });
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : "We couldn't send a reset code. Try again in a moment.");
    }
  };

  return (
    <AuthShell
      dismiss="back"
      title="Reset your password"
      subtitle="We'll email you a 6-digit code to set a new password."
    >
      <Input
        label="Email"
        icon={Mail}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError(null);
          setRequestError(null);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
        autoFocus
        error={error}
        containerClassName="mb-6"
      />
      {requestError ? <Banner tone="destructive" title="Code not sent" message={requestError} className="mb-4" /> : null}
      <Button label="Send code" size="lg" fullWidth loading={isPending} onPress={handleSubmit} />
    </AuthShell>
  );
}
