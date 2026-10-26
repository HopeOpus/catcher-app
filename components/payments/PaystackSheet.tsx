import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircleCheck, CircleX, Clock, Lock, SearchCheck, TriangleAlert, X, type LucideIcon } from 'lucide-react-native';
import { Button, Text } from '@/components/ui';
import { formatNairaFromKobo } from '@/lib/utils';
import { useThemedColors } from '@/hooks/useThemedColors';

// Callback URL patterns to detect payment completion
const CALLBACK_PATTERNS = [
  '/payments/callback',
  '/payments/paystack/callback',
  '/payments/paystack/cancel',
  '/api/v1/payments/callback',
  'checkout=',
  'trxref=',
  'reference=',
  'paystack.co/close',
];

// Success URL patterns
const SUCCESS_PATTERNS = [
  'success=true',
  'status=success',
  'checkout=success',
  '/success',
];

// Cancel/failure patterns
const CANCEL_PATTERNS = [
  'checkout=cancelled',
  'cancelled',
  'canceled',
  '/cancel',
  'status=failed',
  'success=false',
];

export type PaymentOutcome = 'completed' | 'pending' | 'review' | 'failed' | 'cancelled';

export type PaystackSheetProps = {
  visible: boolean;
  authorizationUrl?: string;
  onClose: () => void;
  onCompleted?: (url: string) => void;
  onSuccess?: () => void;
  onCancel?: () => void;
  meta?: { email?: string; amount?: number; phone?: string };
  success?: boolean;
  outcome?: PaymentOutcome | null;
  outcomeMessage?: string | null;
};

type PaymentState =
  | 'loading'
  | 'ready'
  | 'processing'
  | 'success'
  | 'pending'
  | 'review'
  | 'failed'
  | 'error'
  | 'cancelled';

export const PaystackSheet: React.FC<PaystackSheetProps> = ({
  visible,
  authorizationUrl,
  onClose,
  onCompleted,
  onSuccess,
  onCancel,
  meta,
  success: externalSuccess,
  outcome,
  outcomeMessage,
}) => {
  const { colors } = useThemedColors();
  const [paymentState, setPaymentState] = useState<PaymentState>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const webViewRef = useRef<WebView>(null);
  const hasCompletedRef = useRef(false);

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setPaymentState('loading');
      setErrorMessage(null);
      hasCompletedRef.current = false;
    }
  }, [visible]);

  // Handle external success state
  useEffect(() => {
    if (externalSuccess) {
      setPaymentState('success');
    }
  }, [externalSuccess]);

  useEffect(() => {
    if (outcome === 'completed') {
      setPaymentState('success');
    } else if (outcome === 'pending') {
      setPaymentState('pending');
    } else if (outcome === 'review') {
      setPaymentState('review');
    } else if (outcome === 'failed') {
      setPaymentState('failed');
    } else if (outcome === 'cancelled') {
      setPaymentState('cancelled');
    }
  }, [outcome]);

  // Check if URL matches any pattern
  const matchesPattern = (url: string, patterns: string[]): boolean => {
    const lowerUrl = url.toLowerCase();
    return patterns.some(pattern => lowerUrl.includes(pattern.toLowerCase()));
  };

  // Handle navigation state changes
  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    const { url, loading } = navState;

    // Skip if already completed
    if (hasCompletedRef.current) return;

    // Check for callback URL
    if (matchesPattern(url, CALLBACK_PATTERNS)) {
      if (matchesPattern(url, CANCEL_PATTERNS)) {
        hasCompletedRef.current = true;
        setPaymentState('cancelled');
        onCancel?.();
      } else {
        hasCompletedRef.current = true;
        setPaymentState('processing');
        if (matchesPattern(url, SUCCESS_PATTERNS)) {
          onSuccess?.();
        }
      }

      // Always notify parent of URL change
      onCompleted?.(url);
    }

    // Update loading state
    if (!loading && paymentState === 'loading') {
      setPaymentState('ready');
    }
  }, [onCompleted, onSuccess, onCancel, paymentState]);

  // Handle WebView errors
  const handleError = useCallback((syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    setPaymentState('error');
    setErrorMessage(nativeEvent.description || 'Failed to load payment page. Please try again.');
  }, []);

  // Handle HTTP errors
  const handleHttpError = useCallback((syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    if (nativeEvent.statusCode >= 400) {
      setPaymentState('error');
      setErrorMessage(`Payment page error (${nativeEvent.statusCode}). Please try again.`);
    }
  }, []);

  // Retry loading
  const handleRetry = useCallback(() => {
    setPaymentState('loading');
    setErrorMessage(null);
    webViewRef.current?.reload();
  }, []);

  // Handle close with confirmation if payment in progress
  const handleClose = useCallback(() => {
    if (paymentState === 'processing') {
      // Could add confirmation dialog here
      onCancel?.();
    }
    onClose();
  }, [paymentState, onClose, onCancel]);

  type Panel = { icon: LucideIcon; tone: 'success' | 'warning' | 'destructive' | 'brand'; title: string; body: string };
  const panels: Partial<Record<PaymentState, Panel>> = {
    success: {
      icon: CircleCheck,
      tone: 'success',
      title: 'Payment confirmed',
      body: outcomeMessage || 'Your payment went through. Finishing up…',
    },
    pending: {
      icon: Clock,
      tone: 'brand',
      title: 'Payment processing',
      body: outcomeMessage || "Your payment is still being confirmed. You can close this — we'll keep checking.",
    },
    review: {
      icon: SearchCheck,
      tone: 'warning',
      title: 'Payment under review',
      body: outcomeMessage || "Paystack is reviewing this payment. We'll update your plan when it clears.",
    },
    failed: {
      icon: CircleX,
      tone: 'destructive',
      title: 'Payment failed',
      body: outcomeMessage || "The payment didn't go through and you weren't charged. Try again or use another card.",
    },
    cancelled: {
      icon: TriangleAlert,
      tone: 'warning',
      title: 'Payment cancelled',
      body: outcomeMessage || 'The checkout was cancelled. You were not charged.',
    },
    error: {
      icon: TriangleAlert,
      tone: 'destructive',
      title: "Payment page didn't load",
      body: errorMessage || 'Check your connection and try again.',
    },
  };

  const state: PaymentState = externalSuccess ? 'success' : paymentState;
  const panel = panels[state];
  const toneColor = panel
    ? { success: colors.success, warning: colors.warning, destructive: colors.destructive, brand: colors.brand }[panel.tone]
    : colors.brand;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <SafeAreaView edges={['bottom']} className="flex-1 bg-background">
        <View className="flex-row items-center border-b border-border px-4 py-3" style={{ gap: 12 }}>
          <View className="h-9 w-9 items-center justify-center rounded-full bg-accent">
            <Lock size={16} color={colors.brand} />
          </View>
          <View className="flex-1">
            <Text variant="subhead">Secure payment</Text>
            <Text variant="footnote" tone="muted">
              {meta?.amount ? `${formatNairaFromKobo(meta.amount)} · ` : ''}Paystack
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close payment" hitSlop={10} onPress={handleClose} className="h-9 w-9 items-center justify-center rounded-full bg-muted">
            <X size={18} color={colors.foreground} />
          </Pressable>
        </View>

        {panel ? (
          <View className="flex-1 items-center justify-center px-8">
            <panel.icon size={56} color={toneColor} strokeWidth={1.6} />
            <Text variant="title2" className="mt-5 text-center" accessibilityRole="header">
              {panel.title}
            </Text>
            <Text variant="callout" tone="muted" className="mt-2 text-center">
              {panel.body}
            </Text>
            {state === 'success' ? (
              <ActivityIndicator className="mt-6" color={colors.brand} />
            ) : (
              <View className="mt-8 self-stretch" style={{ gap: 10 }}>
                {state === 'error' ? <Button label="Try again" size="lg" fullWidth onPress={handleRetry} /> : null}
                <Button label="Close" size="lg" variant={state === 'error' ? 'ghost' : 'primary'} fullWidth onPress={handleClose} />
              </View>
            )}
          </View>
        ) : !authorizationUrl ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.brand} />
          </View>
        ) : (
          <View className="flex-1">
            <WebView
              ref={webViewRef}
              source={{ uri: authorizationUrl }}
              onLoadStart={() => setPaymentState((current) => (current === 'ready' || current === 'loading' ? 'loading' : current))}
              onLoadEnd={() => setPaymentState((current) => (current === 'loading' ? 'ready' : current))}
              onNavigationStateChange={handleNavigationStateChange}
              onError={handleError}
              onHttpError={handleHttpError}
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              sharedCookiesEnabled
              cacheEnabled={false}
            />
            {paymentState === 'loading' || paymentState === 'processing' ? (
              <View className="absolute inset-0 items-center justify-center bg-background/90">
                <ActivityIndicator size="large" color={colors.brand} />
                <Text variant="callout" tone="muted" className="mt-4">
                  {paymentState === 'processing' ? 'Confirming your payment…' : 'Loading secure checkout…'}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {!panel ? (
          <View className="flex-row items-center justify-center border-t border-border px-4 py-3" style={{ gap: 6 }}>
            <Lock size={12} color={colors.mutedForeground} />
            <Text variant="caption" tone="muted">
              Card details are handled by Paystack, not stored by Catcher
            </Text>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
};

export default PaystackSheet;
