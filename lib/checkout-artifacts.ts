import type {
  BillingReceiptRecord,
  CheckoutArtifactsSnapshot,
  PropertyCheckoutPaymentMethod,
  PropertyCoverageRecord,
  PropertyPlanCode,
  PropertySummaryRecord,
  PropertyType,
} from "@/types/mobile-api";
import { type CurrencyRateSnapshot } from "@/lib/mobile-currency-display";

export const MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 80_000;
export const YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 500_000;
export const PROPERTY_PLAN_GRACE_PERIOD_DAYS = 7;
export const NGN_KOBO_PER_WALLET_CREDIT = 100;

export const PROPERTY_PLAN_DETAILS: Record<
  PropertyPlanCode,
  {
    name: string;
    description: string;
    priceKobo: number;
    durationDays: number | null;
    buttonLabel: string;
    badge?: string;
  }
> = {
  free: {
    name: "Free",
    description: "One lifetime free property registration per account.",
    priceKobo: 0,
    durationDays: null,
    buttonLabel: "Activate Free Plan",
  },
  monthly: {
    name: "Monthly",
    description: "30 days of active protection, then a 7-day grace period.",
    priceKobo: MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 30,
    buttonLabel: "Continue to Payment",
  },
  yearly: {
    name: "Yearly",
    description: "365 days of active protection, then a 7-day grace period.",
    priceKobo: YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 365,
    buttonLabel: "Continue to Payment",
    badge: "Best value",
  },
};

function addDays(value: string, days: number) {
  const result = new Date(value);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString();
}

export function formatNgnFromKobo(amountKobo: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amountKobo / 100);
}

export function formatApproxPlanPriceFromNgnKobo(
  amountKobo: number,
  _snapshot?: CurrencyRateSnapshot | null,
): string {
  if (amountKobo === 0) {
    return "Free";
  }

  return formatNgnFromKobo(amountKobo);
}

export function formatPlanCheckoutNote(amountKobo: number): string {
  if (amountKobo === 0) {
    return "No payment required";
  }

  return `Billed in ${formatNgnFromKobo(amountKobo)} at checkout`;
}

export function convertNgnKoboToWalletCredits(amountKobo: number): number {
  if (!Number.isFinite(amountKobo) || amountKobo <= 0) return 0;
  return Math.ceil(amountKobo / NGN_KOBO_PER_WALLET_CREDIT);
}

export function formatWalletCredits(amountCredits: number): string {
  return `${new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(amountCredits)} Credit${amountCredits === 1 ? "" : "s"}`;
}

export function getCheckoutPaymentLabel(
  paymentMethod: PropertyCheckoutPaymentMethod,
  amountKobo: number,
  snapshot?: CurrencyRateSnapshot | null,
): string {
  if (paymentMethod === "wallet") {
    return formatWalletCredits(convertNgnKoboToWalletCredits(amountKobo));
  }

  return formatApproxPlanPriceFromNgnKobo(amountKobo, snapshot);
}

export function formatCoverageDate(value: string | null | undefined) {
  if (!value) return "Lifetime";
  return new Date(value).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function createPropertySummary(input: {
  id: string;
  name: string;
  type: PropertyType;
  serialNumber: string;
  photoUrl?: string | null;
  dateRegistered?: string | null;
}): PropertySummaryRecord {
  return {
    id: input.id,
    name: input.name,
    type: input.type,
    serialNumber: input.serialNumber,
    photoUrl: input.photoUrl ?? null,
    dateRegistered: input.dateRegistered ?? null,
  };
}

export function buildCoverageSnapshot(input: {
  coverageId: string;
  property: PropertySummaryRecord;
  userId: string;
  planCode: PropertyPlanCode;
  paystackReference?: string | null;
  settledAt?: string;
}): PropertyCoverageRecord {
  const settledAt = input.settledAt ?? new Date().toISOString();
  const plan = PROPERTY_PLAN_DETAILS[input.planCode];
  const expiresAt = plan.durationDays === null ? null : addDays(settledAt, plan.durationDays);
  const graceEndsAt =
    plan.durationDays === null ? null : addDays(expiresAt!, PROPERTY_PLAN_GRACE_PERIOD_DAYS);

  return {
    id: input.coverageId,
    propertyId: input.property.id,
    userId: input.userId,
    planCode: input.planCode,
    planName: plan.name,
    priceNgnKobo: plan.priceKobo,
    currency: "NGN",
    status: "active",
    startsAt: settledAt,
    expiresAt,
    graceEndsAt,
    archivedAt: null,
    paystackReference: input.paystackReference ?? null,
    createdAt: settledAt,
    updatedAt: settledAt,
    property: input.property,
  };
}

export function decorateCoverageSnapshot(
  coverage: PropertyCoverageRecord,
  property: PropertySummaryRecord,
): PropertyCoverageRecord {
  return {
    ...coverage,
    property,
  };
}

export function decorateBillingReceiptSnapshot(
  receipt: BillingReceiptRecord,
  property: PropertySummaryRecord,
  coverage?: PropertyCoverageRecord | null,
): BillingReceiptRecord {
  return {
    ...receipt,
    transactionStatus: receipt.transactionStatus ?? "Confirmed",
    property,
    coverage: coverage
      ? {
          id: coverage.id,
          planCode: coverage.planCode,
          planName: coverage.planName,
          status: coverage.status,
          startsAt: coverage.startsAt,
          expiresAt: coverage.expiresAt,
          graceEndsAt: coverage.graceEndsAt,
        }
      : receipt.coverage ?? null,
  };
}

export function encodeSnapshotParam<T>(value: T): string {
  return encodeURIComponent(JSON.stringify(value));
}

export function decodeSnapshotParam<T>(value: string | string[] | undefined): T | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;

  try {
    return JSON.parse(decodeURIComponent(raw)) as T;
  } catch {
    return null;
  }
}

export function buildArtifactsSnapshot(input: {
  checkoutSessionId?: string | null;
  property: PropertySummaryRecord;
  coverage: PropertyCoverageRecord | null;
  billingReceipt?: BillingReceiptRecord | null;
  settledAt?: string;
}): CheckoutArtifactsSnapshot {
  return {
    checkoutSessionId: input.checkoutSessionId ?? null,
    property: input.property,
    coverage: input.coverage,
    billingReceipt: input.billingReceipt ?? null,
    settledAt: input.settledAt ?? new Date().toISOString(),
  };
}



