import AsyncStorage from "@react-native-async-storage/async-storage";

const PENDING_REFERRAL_CODE_STORAGE_KEY = "catcher.pendingReferralCode";

export function normalizeReferralCode(value: string | null | undefined) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  return normalized.length > 0 ? normalized : null;
}

export function extractReferralCodeFromUrl(url: string | null | undefined) {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url);
    return (
      normalizeReferralCode(parsed.searchParams.get("ref")) ||
      normalizeReferralCode(parsed.searchParams.get("referral")) ||
      normalizeReferralCode(parsed.searchParams.get("code"))
    );
  } catch {
    const match = url.match(/[?&](?:ref|referral|code)=([^&#]+)/i);
    if (!match) {
      return null;
    }

    try {
      return normalizeReferralCode(decodeURIComponent(match[1]));
    } catch {
      return normalizeReferralCode(match[1]);
    }
  }
}

export async function getPendingReferralCode() {
  return normalizeReferralCode(
    await AsyncStorage.getItem(PENDING_REFERRAL_CODE_STORAGE_KEY),
  );
}

export async function setPendingReferralCode(value: string) {
  const normalized = normalizeReferralCode(value);

  if (!normalized) {
    return null;
  }

  await AsyncStorage.setItem(PENDING_REFERRAL_CODE_STORAGE_KEY, normalized);
  return normalized;
}

export async function clearPendingReferralCode() {
  await AsyncStorage.removeItem(PENDING_REFERRAL_CODE_STORAGE_KEY);
}
