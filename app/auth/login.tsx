import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Lock, Mail } from 'lucide-react-native';
import { AuthShell } from '@/components/auth/AuthShell';
import { Banner, Button, Input, Text } from '@/components/ui';
import { useSignIn } from '@/services/auth-hooks';

const HAS_LOGGED_IN_KEY = '@catcher/has_logged_in';

type Errors = { email?: string; password?: string };

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const { mutateAsync: signIn, isPending } = useSignIn();

  useEffect(() => {
    AsyncStorage.getItem(HAS_LOGGED_IN_KEY)
      .then((value) => setReturning(value === 'true'))
      .catch(() => {});
  }, []);

  const validate = () => {
    const next: Errors = {};
    if (!email.trim()) next.email = 'Enter your email address.';
    else if (!/\S+@\S+\.\S+/.test(email.trim())) next.email = "That doesn't look like an email address.";
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    setAuthError(null);
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const result = await signIn({ email: normalizedEmail, password });

      if (result.status === 'needs_second_factor' && result.strategy === 'email_code') {
        router.push({ pathname: '/auth/verify-email', params: { email: normalizedEmail, mode: 'sign-in' } });
        return;
      }

      await AsyncStorage.setItem(HAS_LOGGED_IN_KEY, 'true');
      router.replace('/(tabs)/home');
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setAuthError(error instanceof Error ? error.message : "We couldn't sign you in. Try again in a moment.");
    }
  };

  return (
    <AuthShell
      title={returning ? 'Welcome back' : 'Sign in'}
      subtitle="Sign in to manage your registered property and reports."
      footer={
        <View className="flex-row items-center justify-center">
          <Text variant="callout" tone="muted">
            New to Catcher?{' '}
          </Text>
          <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.replace('/auth/register')}>
            <Text variant="callout" tone="brand" className="font-semibold">
              Create an account
            </Text>
          </Pressable>
        </View>
      }
    >
      <Input
        label="Email"
        icon={Mail}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          setAuthError(null);
        }}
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
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
          setAuthError(null);
        }}
        placeholder="Your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleLogin}
        error={errors.password}
        containerClassName="mb-2"
      />

      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/auth/forgot-password')}
        hitSlop={8}
        className="mb-6 min-h-[36px] self-end justify-center"
      >
        <Text variant="footnote" tone="brand" className="font-semibold">
          Forgot password?
        </Text>
      </Pressable>

      {authError ? <Banner tone="destructive" title="Sign-in failed" message={authError} className="mb-4" /> : null}

      <Button label="Sign in" size="lg" fullWidth loading={isPending} onPress={handleLogin} />
    </AuthShell>
  );
}
