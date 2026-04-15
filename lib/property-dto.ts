import type { PropertyRecord, PropertyStatus } from "@/types/mobile-api";

export type PropertyListStatus = "all" | PropertyStatus;

export const PROPERTY_STATUS_UI: Record<
  PropertyStatus,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgClassName: string;
    borderClassName: string;
    textClassName: string;
    icon: keyof typeof import("@expo/vector-icons").Ionicons.glyphMap;
    gradient: [string, string];
  }
> = {
  Active: {
    label: "Safe",
    shortLabel: "Active",
    color: "#10b981",
    bgClassName: "bg-emerald-500/10",
    borderClassName: "border-emerald-500/30",
    textClassName: "text-emerald-600",
    icon: "shield-checkmark",
    gradient: ["#059669", "#10b981"],
  },
  Stolen: {
    label: "Stolen",
    shortLabel: "Stolen",
    color: "#ef4444",
    bgClassName: "bg-red-500/10",
    borderClassName: "border-red-500/30",
    textClassName: "text-red-600",
    icon: "alert-circle",
    gradient: ["#dc2626", "#ef4444"],
  },
  Flagged: {
    label: "Flagged",
    shortLabel: "Flagged",
    color: "#f59e0b",
    bgClassName: "bg-amber-500/10",
    borderClassName: "border-amber-500/30",
    textClassName: "text-amber-600",
    icon: "help-circle",
    gradient: ["#d97706", "#f59e0b"],
  },
};

export function getPropertyImageUrls(property: PropertyRecord): string[] {
  if (Array.isArray(property.photo_urls) && property.photo_urls.length > 0) {
    return property.photo_urls;
  }

  return property.photo_url ? [property.photo_url] : [];
}

export function getPropertyCoverUrl(property: PropertyRecord): string | null {
  return property.photo_url || getPropertyImageUrls(property)[0] || null;
}

export function filterProperties(
  properties: PropertyRecord[],
  filters: {
    status?: PropertyListStatus;
    query?: string;
  },
): PropertyRecord[] {
  const normalizedQuery = filters.query?.trim().toLowerCase();

  return properties.filter((property) => {
    const statusMatches =
      !filters.status || filters.status === "all"
        ? true
        : property.status === filters.status;

    const queryMatches = normalizedQuery
      ? [
          property.name,
          property.serial_number,
          property.type,
          property.description,
        ]
          .filter((value): value is string => typeof value === "string")
          .some((value) => value.toLowerCase().includes(normalizedQuery))
      : true;

    return statusMatches && queryMatches;
  });
}
