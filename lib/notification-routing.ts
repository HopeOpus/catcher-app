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
