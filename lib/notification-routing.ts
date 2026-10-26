import type { AppNotificationRecord } from "@/types/mobile-api";

function getPayloadRoute(payload: AppNotificationRecord["payload"]) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const target = payload.targetMobileRoute;
  return typeof target === "string" && target.trim().length > 0 ? target.trim() : null;
}

function mapWebPathToMobileRoute(linkPath: string | null) {
  if (!linkPath) {
    return null;
  }

  if (linkPath.startsWith("/dashboard/notifications")) {
    return "/notifications";
  }

  if (linkPath.startsWith("/dashboard/wallet")) {
    return "/wallet";
  }

  if (linkPath.startsWith("/dashboard/stolen-reports")) {
    return "/(tabs)/reports";
  }

  if (linkPath.startsWith("/dashboard/subscriptions")) {
    return "/wallet/subscriptions";
  }

  const receiptMatch = linkPath.match(/\/dashboard\/receipts\/([^/]+)/);
  if (receiptMatch?.[1]) {
    return `/items/receipts/${receiptMatch[1]}`;
  }

  if (linkPath.startsWith("/dashboard/receipts")) {
    return "/wallet/receipts";
  }

  const propertyMatch = linkPath.match(/\/dashboard\/properties\/([^/]+)/);
  if (propertyMatch?.[1]) {
    return `/items/${propertyMatch[1]}`;
  }

  return null;
}

export function resolveNotificationRoute(notification: AppNotificationRecord) {
  const payloadRoute = getPayloadRoute(notification.payload);
  if (payloadRoute) {
    return payloadRoute;
  }

  if (notification.stolenReportId || notification.type === "StolenReportUpdated") {
    return "/(tabs)/reports";
  }

  if (notification.coverageId) {
    return `/items/coverage/${notification.coverageId}`;
  }

  if (notification.propertyId) {
    return `/items/${notification.propertyId}`;
  }

  if (
    notification.type === "ReferralSignupDetected" ||
    notification.type === "ReferralSuccessful" ||
    notification.type === "ReferralMilestoneReached" ||
    notification.type === "AmbassadorBadgeEarned"
  ) {
    return "/wallet/referrals";
  }

  if (
    notification.type === "CreditsReceived" ||
    notification.type === "CreditsTransferred" ||
    notification.type === "CreditsExpired"
  ) {
    return "/wallet/transactions";
  }

  if (notification.type === "CreditsExpiringSoon") {
    return "/wallet";
  }

  return mapWebPathToMobileRoute(notification.linkPath);
}
