import {
  PROPERTY_PLAN_DEFINITIONS,
  PROPERTY_PLAN_GRACE_PERIOD_DAYS,
} from '@/lib/property-plans';
import { formatNairaFromKobo } from '@/lib/utils';

export const PROPERTY_GRACE_DAYS_LABEL = `${PROPERTY_PLAN_GRACE_PERIOD_DAYS}-day`;

/** "Your first property is free. After that it's ₦800 a month or ₦5,000 a year." built from the live plan table. */
export function planPriceSummary() {
  const monthly = PROPERTY_PLAN_DEFINITIONS.find((plan) => plan.code === 'monthly');
  const yearly = PROPERTY_PLAN_DEFINITIONS.find((plan) => plan.code === 'yearly');
  const parts = [
    monthly ? `${formatNairaFromKobo(monthly.priceNgnKobo)} a month` : null,
    yearly ? `${formatNairaFromKobo(yearly.priceNgnKobo)} a year` : null,
  ].filter(Boolean);
  return `Your first property is free. After that it's ${parts.join(' or ')}.`;
}
