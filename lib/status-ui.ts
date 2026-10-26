import { CircleAlert, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import type { BadgeTone } from '@/components/ui/badge';
import type {
  ItemStatus,
  PropertyCoverageStatus,
  PropertyStatus,
  StolenReportStatus,
} from '@/types/mobile-api';

type StatusUi = { label: string; tone: BadgeTone; icon?: LucideIcon };

// Labels match the web dashboard badges.
export const PROPERTY_STATUS: Record<PropertyStatus, StatusUi> = {
  Active: { label: 'Active', tone: 'success', icon: ShieldCheck },
  Flagged: { label: 'Flagged', tone: 'warning', icon: CircleAlert },
  Stolen: { label: 'Stolen', tone: 'destructive', icon: ShieldAlert },
};

/** Registry search results use safe/stolen/unknown instead of property statuses. */
export const REGISTRY_STATUS: Record<ItemStatus, StatusUi> = {
  safe: { label: 'Not reported stolen', tone: 'success', icon: ShieldCheck },
  stolen: { label: 'Reported stolen', tone: 'destructive', icon: ShieldAlert },
  unknown: { label: 'Flagged', tone: 'warning', icon: CircleAlert },
};

export const COVERAGE_STATUS: Record<PropertyCoverageStatus, StatusUi> = {
  active: { label: 'Active', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'brand' },
  grace: { label: 'Grace period', tone: 'warning' },
  archived: { label: 'Archived', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export const REPORT_STATUS: Record<StolenReportStatus, StatusUi> = {
  Reported: { label: 'Reported', tone: 'destructive' },
  UnderInvestigation: { label: 'Under investigation', tone: 'warning' },
  Resolved: { label: 'Resolved', tone: 'success' },
};

export function propertyStatusUi(status: string | null | undefined): StatusUi {
  return PROPERTY_STATUS[status as PropertyStatus] ?? { label: status || 'Unknown', tone: 'neutral' };
}

export function coverageStatusUi(status: string | null | undefined): StatusUi {
  return COVERAGE_STATUS[status as PropertyCoverageStatus] ?? { label: status || 'Unknown', tone: 'neutral' };
}

export function reportStatusUi(status: string | null | undefined, label?: string): StatusUi {
  const known = REPORT_STATUS[status as StolenReportStatus];
  return known ?? { label: label || status || 'Unknown', tone: 'neutral' };
}
