// Copied from the web app (www.catcher.com.ng/lib/property-plans.ts). Keep in sync.
import type { PropertyPlanCode as PropertyPlanCodeValue } from "@/types/mobile-api";

export const MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 80_000;
export const YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 500_000;
/** Business plans sit slightly above the personal prices. No free tier. */
export const BUSINESS_MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 100_000;
export const BUSINESS_YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO = 600_000;
export const PROPERTY_PLAN_GRACE_PERIOD_DAYS = 7;
export const FREE_PROPERTY_PLAN_LIFETIME_LIMIT = 1;

/** Who a plan is sold to: an individual, or a business account. */
export type PropertyPlanAudience = "personal" | "business";

export type PropertyPlanDefinition = {
  code: PropertyPlanCodeValue;
  name: string;
  description: string;
  priceNgnKobo: number;
  durationDays: number | null;
  buttonLabel: string;
  badge?: string;
};

export const PROPERTY_PLAN_DEFINITIONS: readonly PropertyPlanDefinition[] = [
  {
    code: "free",
    name: "Free",
    description:
      "One lifetime free property registration per account. Public stolen reporting stays available.",
    priceNgnKobo: 0,
    durationDays: null,
    buttonLabel: "Activate Free Subscription",
  },
  {
    code: "monthly",
    name: "Monthly",
    description:
      "Pay per property for 30 days of active protection, followed by a 7-day grace period before archive.",
    priceNgnKobo: MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 30,
    buttonLabel: "Continue to Payment",
  },
  {
    code: "yearly",
    name: "Yearly",
    description:
      "Pay per property for 365 days of active protection, followed by a 7-day grace period before archive.",
    priceNgnKobo: YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 365,
    buttonLabel: "Continue to Payment",
    badge: "Best value",
  },
] as const;

export const BUSINESS_PROPERTY_PLAN_DEFINITIONS: readonly PropertyPlanDefinition[] = [
  {
    code: "monthly",
    name: "Business Monthly",
    description:
      "Per business asset: 30 days of active protection under your business name, followed by a 7-day grace period before archive.",
    priceNgnKobo: BUSINESS_MONTHLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 30,
    buttonLabel: "Continue to Payment",
  },
  {
    code: "yearly",
    name: "Business Yearly",
    description:
      "Per business asset: 365 days of active protection under your business name, followed by a 7-day grace period before archive.",
    priceNgnKobo: BUSINESS_YEARLY_PROPERTY_PLAN_PRICE_NGN_KOBO,
    durationDays: 365,
    buttonLabel: "Continue to Payment",
    badge: "Best value",
  },
] as const;

const PROPERTY_PLAN_MAPS: Record<PropertyPlanAudience, Map<PropertyPlanCodeValue, PropertyPlanDefinition>> = {
  personal: new Map(PROPERTY_PLAN_DEFINITIONS.map((plan) => [plan.code, plan])),
  business: new Map(BUSINESS_PROPERTY_PLAN_DEFINITIONS.map((plan) => [plan.code, plan])),
};

export function getPropertyPlanDefinitions(
  audience: PropertyPlanAudience = "personal",
): readonly PropertyPlanDefinition[] {
  return audience === "business"
    ? BUSINESS_PROPERTY_PLAN_DEFINITIONS
    : PROPERTY_PLAN_DEFINITIONS;
}

export function isPropertyPlanAvailable(
  planCode: PropertyPlanCodeValue,
  audience: PropertyPlanAudience = "personal",
): boolean {
  return PROPERTY_PLAN_MAPS[audience].has(planCode);
}

export function getPropertyPlanDefinition(
  planCode: PropertyPlanCodeValue,
  audience: PropertyPlanAudience = "personal",
): PropertyPlanDefinition {
  const plan = PROPERTY_PLAN_MAPS[audience].get(planCode);

  if (!plan) {
    throw new Error(
      audience === "business" && planCode === "free"
        ? "Business accounts do not include a free plan. Choose Monthly or Yearly."
        : `Unknown property plan: ${planCode}`,
    );
  }

  return plan;
}

export function formatNgnFromKobo(amountKobo: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amountKobo / 100);
}

function addDays(value: Date, days: number): Date {
  const result = new Date(value);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function buildPropertyCoverageWindow(options: {
  planCode: PropertyPlanCodeValue;
  settledAt: Date;
  renewFromExpiresAt?: Date | null;
}) {
  const { planCode, settledAt, renewFromExpiresAt = null } = options;
  const plan = getPropertyPlanDefinition(planCode);
  const shouldExtendFromExistingExpiry =
    renewFromExpiresAt instanceof Date &&
    renewFromExpiresAt.getTime() > settledAt.getTime();
  const startsAt = shouldExtendFromExistingExpiry
    ? renewFromExpiresAt
    : settledAt;

  if (plan.durationDays === null) {
    return {
      startsAt,
      expiresAt: null,
      graceEndsAt: null,
    };
  }

  const expiresAt = addDays(startsAt, plan.durationDays);
  const graceEndsAt = addDays(expiresAt, PROPERTY_PLAN_GRACE_PERIOD_DAYS);

  return {
    startsAt,
    expiresAt,
    graceEndsAt,
  };
}
