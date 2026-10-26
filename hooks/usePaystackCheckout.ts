import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { PaymentOutcome } from '@/components/payments/PaystackSheet';
import { QUERY_KEYS, useVerifyPropertyCheckout } from '@/services/api-hooks';
import type { PropertyCheckoutVerificationResult } from '@/types/mobile-api';

const has = (value: string, token: string) => value.toLowerCase().includes(token.toLowerCase());

/** Reads the outcome Paystack's redirect URL implies, before we verify with the server. */
export function inferPaymentUrlOutcome(url: string): PaymentOutcome | null {
  if (has(url, 'checkout=cancelled') || has(url, '/payments/paystack/cancel') || has(url, 'cancelled') || has(url, 'canceled')) {
    return 'cancelled';
  }
  if (has(url, 'checkout=failed') || has(url, 'status=failed')) return 'failed';
  if (has(url, 'checkout=review')) return 'review';
  if (has(url, 'checkout=processing')) return 'pending';
  if (has(url, 'checkout=success') || has(url, 'success=true')) return 'completed';
  return null;
}

type Options = {
  onVerified?: (result: Extract<PropertyCheckoutVerificationResult, { outcome: 'completed' }>) => void;
};

/**
 * Drives the Paystack sheet: open it with an authorization URL, then verify the
 * reference with the backend when Paystack redirects back.
 */
export function usePaystackCheckout({ onVerified }: Options = {}) {
  const queryClient = useQueryClient();
  const verify = useVerifyPropertyCheckout();
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState<string | undefined>();
  const [reference, setReference] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<PaymentOutcome | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const open = useCallback((authorizationUrl: string, paymentReference: string) => {
    setUrl(authorizationUrl);
    setReference(paymentReference);
    setOutcome(null);
    setMessage(null);
    setVisible(true);
  }, []);

  const onCompleted = useCallback(
    async (redirectUrl: string) => {
      if (inferPaymentUrlOutcome(redirectUrl) === 'cancelled') {
        setOutcome('cancelled');
        setMessage('This checkout was cancelled. You were not charged.');
        return;
      }
      if (!reference) return;

      const result = await verify.mutateAsync(reference);
      const data = result.data;
      if (data?.outcome === 'completed') {
        setOutcome('completed');
        setMessage('Payment confirmed.');
        queryClient.invalidateQueries();
        onVerified?.(data);
        return;
      }
      if (data?.outcome === 'pending' || data?.outcome === 'review') {
        setOutcome(data.outcome);
        setMessage(data.message || 'Your payment is still being confirmed. We will keep checking.');
        return;
      }
      setOutcome('failed');
      setMessage(data?.message || result.message || "We couldn't confirm the payment.");
    },
    [reference, verify, queryClient, onVerified]
  );

  return {
    sheetProps: {
      visible,
      authorizationUrl: url,
      success: outcome === 'completed',
      outcome,
      outcomeMessage: message,
      onClose: () => setVisible(false),
      onCompleted,
    },
    open,
    outcome,
    verifying: verify.isPending,
  };
}
