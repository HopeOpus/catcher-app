import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';
import { CatcherMark } from '@/components/brand/CatcherMark';
import { IconButton, Text } from '@/components/ui';

type AuthShellProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** "close" for screens presented as a modal from Welcome, "back" for steps inside a flow. */
  dismiss?: 'close' | 'back';
};

export function AuthShell({ title, subtitle, children, footer, dismiss = 'close' }: AuthShellProps) {
  const insets = useSafeAreaInsets();

  const handleDismiss = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    // Close-style screens open as iOS sheets, which already sit below the status bar.
    <View className="flex-1 bg-background" style={{ paddingTop: Platform.OS === 'ios' && dismiss === 'close' ? 12 : insets.top + 8 }}>
      <View className="flex-row items-center justify-between px-4">
        <IconButton
          icon={dismiss === 'close' ? X : ChevronLeft}
          label={dismiss === 'close' ? 'Close' : 'Back'}
          variant="plain"
          onPress={handleDismiss}
        />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 16) + 16 }}
        >
          <View className="mb-8 mt-4">
            <CatcherMark size={40} />
            <Text variant="largeTitle" className="mt-6" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="callout" tone="muted" className="mt-2">
                {subtitle}
              </Text>
            ) : null}
          </View>
          {children}
          {footer ? <View className="mt-auto pt-8">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
