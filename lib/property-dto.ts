import type { PropertyRecord, PropertyStatus } from "@/types/mobile-api";

export type PropertyListStatus = "all" | PropertyStatus;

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
