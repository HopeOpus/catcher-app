import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useThemedColors } from '@/hooks/useThemedColors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';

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
  const { theme, colors } = useThemedColors();
  const [paymentState, setPaymentState] = useState<PaymentState>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const webViewRef = useRef<WebView>(null);
  const hasCompletedRef = useRef(false);

  // Spinner animation
  const spinnerRotation = useSharedValue(0);

  useEffect(() => {
    if (paymentState === 'loading' || paymentState === 'processing') {
      spinnerRotation.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      spinnerRotation.value = 0;
    }
  }, [paymentState, spinnerRotation]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinnerRotation.value}deg` }],
  }));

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

  // Format amount
  const formattedAmount = meta?.amount ? `₦${(meta.amount / 100).toLocaleString()}` : null;

  // Render header
  const renderHeader = () => (
    <View className="border-b border-border/30">
      <LinearGradient
        colors={theme === 'dark'
          ? ['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']
          : ['rgba(99, 102, 241, 0.08)', 'rgba(139, 92, 246, 0.03)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center mr-3">
            <Ionicons name="card-outline" size={20} color={colors.primary} />
          </View>
          <View>
            <Text className="text-foreground font-semibold text-base">Secure Payment</Text>
            {(meta?.email || formattedAmount) && (
              <Text className="text-xs text-muted-foreground mt-0.5">
                {meta?.email ? `${meta.email}` : ''}
                {meta?.email && formattedAmount ? ' • ' : ''}
                {formattedAmount}
              </Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          onPress={handleClose}
          className="w-9 h-9 rounded-full bg-muted/50 items-center justify-center"
        >
          <Ionicons name="close" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </LinearGradient>

      {/* Progress indicator */}
      {paymentState === 'loading' && loadProgress > 0 && loadProgress < 1 && (
        <View className="h-1 bg-muted/30">
          <View
            className="h-full bg-primary"
            style={{ width: `${loadProgress * 100}%` }}
          />
        </View>
      )}
    </View>
  );

  // Render success state
  const renderSuccess = () => (
    <Animated.View
      entering={FadeIn.duration(300)}
      className="flex-1 items-center justify-center px-6"
    >
      <View className="items-center">
        <LinearGradient
          colors={['#10b981', '#059669']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}
        >
          <Ionicons name="checkmark" size={40} color="#ffffff" />
        </LinearGradient>

        <Text className="text-2xl font-bold text-foreground mb-2 text-center">
          Payment Successful!
        </Text>
        <Text className="text-base text-muted-foreground text-center mb-6">
          {formattedAmount ? `Your payment of ${formattedAmount} has been processed.` : 'Your payment has been processed.'}
        </Text>

        <View className="w-full rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 mb-6">
          <View className="flex-row items-center">
            <Ionicons name="information-circle" size={18} color="#10b981" />
            <Text className="text-sm text-emerald-600 ml-2 flex-1">
              Finalizing your registration. Please wait...
            </Text>
          </View>
        </View>

        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    </Animated.View>
  );

  // Render error state
  const renderError = () => (
    <Animated.View
      entering={FadeIn.duration(300)}
      className="flex-1 items-center justify-center px-6"
    >
      <View className="items-center">
        <View className="w-20 h-20 rounded-full bg-destructive/10 items-center justify-center mb-6">
          <Ionicons name="alert-circle" size={40} color={colors.destructive} />
        </View>

        <Text className="text-xl font-bold text-foreground mb-2 text-center">
          Something Went Wrong
        </Text>
        <Text className="text-sm text-muted-foreground text-center mb-6 px-4">
          {errorMessage || 'Unable to load payment page. Please check your connection and try again.'}
        </Text>

        <TouchableOpacity
          onPress={handleRetry}
          className="bg-primary rounded-xl px-8 py-3 mb-4"
        >
          <Text className="text-primary-foreground font-semibold">Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleClose}>
          <Text className="text-muted-foreground">Cancel Payment</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  // Render cancelled state
  const renderCancelled = () => (
    <Animated.View
      entering={FadeIn.duration(300)}
      className="flex-1 items-center justify-center px-6"
    >
      <View className="items-center">
        <View className="w-20 h-20 rounded-full bg-amber-500/10 items-center justify-center mb-6">
          <Ionicons name="close-circle" size={40} color="#f59e0b" />
        </View>

        <Text className="text-xl font-bold text-foreground mb-2 text-center">
          Payment Cancelled
        </Text>
        <Text className="text-sm text-muted-foreground text-center mb-6">
          Your payment was cancelled. No charges were made.
        </Text>

        <TouchableOpacity
          onPress={handleClose}
          className="bg-primary rounded-xl px-8 py-3"
        >
          <Text className="text-primary-foreground font-semibold">Close</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderPending = () => (
    <Animated.View entering={FadeIn.duration(300)} className="flex-1 items-center justify-center px-6">
      <View className="items-center">
        <Animated.View style={spinnerStyle}>
          <Ionicons name="time-outline" size={40} color={colors.primary} />
        </Animated.View>
        <Text className="mt-6 text-2xl font-bold text-foreground text-center">
          Payment Pending
        </Text>
        <Text className="mt-2 text-sm text-muted-foreground text-center">
          {outcomeMessage || 'Your payment is still being confirmed. The backend webhook will keep finalizing it in the background.'}
        </Text>
        <TouchableOpacity onPress={handleClose} className="mt-6 bg-primary rounded-xl px-8 py-3">
          <Text className="text-primary-foreground font-semibold">Close</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderReview = () => (
    <Animated.View entering={FadeIn.duration(300)} className="flex-1 items-center justify-center px-6">
      <View className="items-center">
        <View className="w-20 h-20 rounded-full bg-amber-500/10 items-center justify-center mb-6">
          <Ionicons name="search" size={36} color="#f59e0b" />
        </View>
        <Text className="text-2xl font-bold text-foreground text-center">
          Payment Under Review
        </Text>
        <Text className="mt-2 text-sm text-muted-foreground text-center">
          {outcomeMessage || 'Your payment needs a little more review. We will keep checking in the background.'}
        </Text>
        <TouchableOpacity onPress={handleClose} className="mt-6 bg-primary rounded-xl px-8 py-3">
          <Text className="text-primary-foreground font-semibold">Close</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderFailed = () => (
    <Animated.View entering={FadeIn.duration(300)} className="flex-1 items-center justify-center px-6">
      <View className="items-center">
        <View className="w-20 h-20 rounded-full bg-destructive/10 items-center justify-center mb-6">
          <Ionicons name="close-circle" size={40} color={colors.destructive} />
        </View>
        <Text className="text-2xl font-bold text-foreground text-center">
          Payment Failed
        </Text>
        <Text className="mt-2 text-sm text-muted-foreground text-center">
          {outcomeMessage || 'We could not confirm this payment. You can close this screen and try again.'}
        </Text>
        <TouchableOpacity onPress={handleClose} className="mt-6 bg-primary rounded-xl px-8 py-3">
          <Text className="text-primary-foreground font-semibold">Close</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  // Render loading state
  const renderLoading = () => (
    <View className="flex-1 items-center justify-center">
      <Animated.View style={spinnerStyle}>
        <Ionicons name="refresh" size={32} color={colors.primary} />
      </Animated.View>
      <Text className="text-muted-foreground mt-4">Loading payment page...</Text>
    </View>
  );

  // Render WebView
  const renderWebView = () => (
    <View className="flex-1">
      {!authorizationUrl ? (
        renderLoading()
      ) : (
        <>
          <WebView
            ref={webViewRef}
            source={{ uri: authorizationUrl }}
            onLoadStart={() => setPaymentState('loading')}
            onLoadEnd={() => {
              if (paymentState === 'loading') {
                setPaymentState('ready');
              }
            }}
            onLoadProgress={({ nativeEvent }) => setLoadProgress(nativeEvent.progress)}
            onNavigationStateChange={handleNavigationStateChange}
            onError={handleError}
            onHttpError={handleHttpError}
            startInLoadingState
            renderLoading={() => (
              <View className="absolute inset-0 items-center justify-center bg-background">
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            )}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            cacheEnabled={false}
            incognito={false}
          />

          {/* Loading overlay */}
          {paymentState === 'loading' && (
            <View className="absolute inset-0 items-center justify-center bg-background/80">
              <Animated.View style={spinnerStyle}>
                <Ionicons name="refresh" size={32} color={colors.primary} />
              </Animated.View>
              <Text className="text-muted-foreground mt-4">Loading secure payment...</Text>
            </View>
          )}
        </>
      )}
    </View>
  );

  // Render footer with security note
  const renderFooter = () => (
    <View className="px-4 py-3 border-t border-border/30 bg-muted/20">
      <View className="flex-row items-center justify-center">
        <Ionicons name="lock-closed" size={12} color={colors.mutedForeground} />
        <Text className="text-[10px] text-muted-foreground ml-1.5">
          Secured by Paystack • 256-bit SSL encryption
        </Text>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <SafeAreaView className={`flex-1 ${theme} bg-background`}>
        {renderHeader()}

        {/* Content based on state */}
        {paymentState === 'success' || externalSuccess ? (
          renderSuccess()
        ) : paymentState === 'pending' ? (
          renderPending()
        ) : paymentState === 'review' ? (
          renderReview()
        ) : paymentState === 'failed' ? (
          renderFailed()
        ) : paymentState === 'error' ? (
          renderError()
        ) : paymentState === 'cancelled' ? (
          renderCancelled()
        ) : (
          renderWebView()
        )}

        {/* Only show footer when WebView is active */}
        {!['success', 'pending', 'review', 'failed', 'error', 'cancelled'].includes(paymentState) && !externalSuccess && renderFooter()}
      </SafeAreaView>
    </Modal>
  );
};
