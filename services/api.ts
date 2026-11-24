import { getCurrentAuthUser } from "@/lib/auth-bridge";
import type { PropertyListStatus } from "@/lib/property-dto";
import { sharedBackend } from ".";
import { PaginatedResponse, Response } from "@/types/api-generics";
import {
  AppNotificationRecord,
  AppNotificationStatus,
  BillingReceiptListItemRecord,
  BillingReceiptRecord,
  ItemStatus,
  NotificationListResponse,
  NotificationMutationResult,
  PropertyCoverageListItemRecord,
  PropertyCoverageRecord,
  PropertyCheckoutPayload,
  PropertyCheckoutResult,
  PropertyCheckoutVerificationResult,
  PropertyRecord,
  PropertyWritePayload,
  ReferralAttachResult,
  ReferralProfileRecord,
  ReferralSummaryRecord,
  RegistrySearchItem,
  SharedUserProfileRecord,
  SharedUserProfileWritePayload,
  WalletSummaryRecord,
  WalletTransactionRecord,
  WalletTransactionType,
  WalletTransferPayload,
  WalletTransferResult,
  AccountContextResponse,
  StolenReportCreatePayload,
  StolenReportRecord,
  PropertyPlanCode,
} from "@/types/mobile-api";

function getErrorMessage(error: any) {
  return error?.response?.data?.message || error?.response?.data?.error || error?.message || "Request failed";
}

function buildResponseError<T>(error: any, fallbackData: T | null = null): Response<T> {
  const message = getErrorMessage(error);
  return {
    data: fallbackData,
    error: {
      message,
      details: error?.response?.data?.fieldErrors ?? error?.response?.data?.details,
    },
    status: error?.response?.status,
    message,
  };
}

function buildPaginatedError<T>(error: any, fallbackData: T): PaginatedResponse<T> {
  const message = getErrorMessage(error);
  return {
    data: fallbackData,
    error: {
      message,
      details: error?.response?.data?.fieldErrors ?? error?.response?.data?.details,
    },
    status: error?.response?.status,
    message,
    count: 0,
    next: "",
    previous: "",
  };
}

export const getCurrentUser = async () => {
  return {
    data: {
      user: getCurrentAuthUser(),
    },
    error: null,
  };
};

export const getProperties = async (params?: {
  limit?: number;
  offset?: number;
  status?: PropertyListStatus;
  query?: string;
}): Promise<PaginatedResponse<PropertyRecord[]>> => {
  try {
    const requestParams: Record<string, string | number> = {};

    if (typeof params?.limit === "number") {
      requestParams.limit = params.limit;
    }

    if (typeof params?.offset === "number") {
      requestParams.offset = params.offset;
    }

    if (params?.status && params.status !== "all") {
      requestParams.status = params.status;
    }

    if (params?.query?.trim()) {
      requestParams.query = params.query.trim();
    }

    const { data } = await sharedBackend.get<PaginatedResponse<PropertyRecord[]>>(
      "/properties",
      {
        params: requestParams,
      },
    );
    return {
      data: Array.isArray(data?.data) ? data.data : [],
      error: data?.error ?? null,
      status: data?.status ?? 200,
      message: data?.message ?? "Properties fetched successfully.",
      count: typeof data?.count === "number" ? data.count : 0,
      next: data?.next ?? "",
      previous: data?.previous ?? "",
    };
  } catch (error: any) {
    return buildPaginatedError<PropertyRecord[]>(error, []);
  }
};

export const getProperty = async (id: string): Promise<Response<PropertyRecord>> => {
  try {
    const { data } = await sharedBackend.get<PropertyRecord>(`/properties/${encodeURIComponent(id)}`);

    return {
      data,
      error: null,
      status: 200,
      message: "Property fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<PropertyRecord>(error);
  }
};

export const emailPropertyCertificate = async (id: string): Promise<Response<{ email: string }>> => {
  try {
    const { data } = await sharedBackend.post<{ email: string }>(
      `/properties/${encodeURIComponent(id)}/certificate`,
    );

    return { data, error: null, status: 200, message: `Certificate sent to ${data.email}.` };
  } catch (error: any) {
    return buildResponseError<{ email: string }>(error);
  }
};

export const updateProperty = async (
  id: string,
  propertyData: PropertyWritePayload,
): Promise<Response<PropertyRecord | null>> => {
  try {
    const { data } = await sharedBackend.put<PropertyRecord>("/properties", {
      ...propertyData,
      id,
    });

    return {
      data,
      error: null,
      status: 200,
      message: "Property updated successfully.",
    };
  } catch (error: any) {
    return buildResponseError<PropertyRecord | null>(error);
  }
};

export const deleteProperty = async (id: string): Promise<Response<null>> => {
  try {
    const { data } = await sharedBackend.delete("/properties", {
      params: { id },
    });

    return {
      data: null,
      error: null,
      status: 200,
      message: data?.message || "Property deleted successfully.",
    };
  } catch (error: any) {
    return buildResponseError<null>(error);
  }
};

export const getCoverage = async (coverageId: string): Promise<Response<PropertyCoverageRecord>> => {
  try {
    const { data } = await sharedBackend.get<PropertyCoverageRecord>(
      `/property-coverages/${encodeURIComponent(coverageId)}`,
    );
    return {
      data,
      error: null,
      status: 200,
      message: "Coverage fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<PropertyCoverageRecord>(error);
  }
};

export const getBillingReceipt = async (
  receiptNumber: string,
): Promise<Response<BillingReceiptRecord>> => {
  try {
    const { data } = await sharedBackend.get<BillingReceiptRecord>(
      `/billing-receipts/${encodeURIComponent(receiptNumber)}`,
    );
    return {
      data,
      error: null,
      status: 200,
      message: "Receipt fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<BillingReceiptRecord>(error);
  }
};

export const getBillingReceipts = async (params?: {
  limit?: number;
  propertyId?: string;
}): Promise<PaginatedResponse<BillingReceiptListItemRecord[]>> => {
  try {
    const requestParams: Record<string, string | number> = {};

    if (typeof params?.limit === "number") {
      requestParams.limit = params.limit;
    }

    if (params?.propertyId) {
      requestParams.propertyId = params.propertyId;
    }

    const { data } = await sharedBackend.get<PaginatedResponse<BillingReceiptListItemRecord[]>>(
      "/billing-receipts",
      {
        params: requestParams,
      },
    );
    return {
      data: Array.isArray(data?.data) ? data.data : [],
      error: data?.error ?? null,
      status: data?.status ?? 200,
      message: data?.message ?? "Billing receipts fetched successfully.",
      count: typeof data?.count === "number" ? data.count : 0,
      next: data?.next ?? "",
      previous: data?.previous ?? "",
    };
  } catch (error: any) {
    return buildPaginatedError<BillingReceiptListItemRecord[]>(error, []);
  }
};

export const getPropertyCoverages = async (params?: {
  limit?: number;
  propertyId?: string;
}): Promise<PaginatedResponse<PropertyCoverageListItemRecord[]>> => {
  try {
    const requestParams: Record<string, string | number> = {};

    if (typeof params?.limit === "number") {
      requestParams.limit = params.limit;
    }

    if (params?.propertyId) {
      requestParams.propertyId = params.propertyId;
    }

    const { data } = await sharedBackend.get<PaginatedResponse<PropertyCoverageListItemRecord[]>>(
      "/property-coverages",
      {
        params: requestParams,
      },
    );
    return {
      data: Array.isArray(data?.data) ? data.data : [],
      error: data?.error ?? null,
      status: data?.status ?? 200,
      message: data?.message ?? "Property coverages fetched successfully.",
      count: typeof data?.count === "number" ? data.count : 0,
      next: data?.next ?? "",
      previous: data?.previous ?? "",
    };
  } catch (error: any) {
    return buildPaginatedError<PropertyCoverageListItemRecord[]>(error, []);
  }
};

export const getNotifications = async (params?: {
  limit?: number;
  offset?: number;
  status?: AppNotificationStatus | "all";
}): Promise<NotificationListResponse> => {
  try {
    const requestParams: Record<string, string | number> = {};

    if (typeof params?.limit === "number") {
      requestParams.limit = params.limit;
    }

    if (typeof params?.offset === "number") {
      requestParams.offset = params.offset;
    }

    if (params?.status && params.status !== "all") {
      requestParams.status = params.status;
    }

    const { data } = await sharedBackend.get<NotificationListResponse>("/notifications", {
      params: requestParams,
    });

    return {
      data: Array.isArray(data?.data) ? data.data : [],
      error: data?.error ?? null,
      status: data?.status ?? 200,
      message: data?.message ?? "Notifications fetched successfully.",
      count: typeof data?.count === "number" ? data.count : 0,
      next: data?.next ?? "",
      previous: data?.previous ?? "",
      unreadCount: typeof data?.unreadCount === "number" ? data.unreadCount : 0,
    };
  } catch (error: any) {
    return {
      ...buildPaginatedError<AppNotificationRecord[]>(error, []),
      unreadCount: 0,
    };
  }
};

export const markNotificationAsRead = async (
  notificationId: string,
): Promise<Response<NotificationMutationResult>> => {
  try {
    const { data } = await sharedBackend.post<NotificationMutationResult>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
    );

    return {
      data,
      error: null,
      status: 200,
      message: data?.status ? "Notification marked as read." : "Notification updated successfully.",
    };
  } catch (error: any) {
    return buildResponseError<NotificationMutationResult>(error);
  }
};

export const archiveNotification = async (
  notificationId: string,
): Promise<Response<NotificationMutationResult>> => {
  try {
    const { data } = await sharedBackend.post<NotificationMutationResult>(
      `/notifications/${encodeURIComponent(notificationId)}/archive`,
    );

    return {
      data,
      error: null,
      status: 200,
      message: data?.status ? "Notification archived." : "Notification updated successfully.",
    };
  } catch (error: any) {
    return buildResponseError<NotificationMutationResult>(error);
  }
};

export const markAllNotificationsRead = async (): Promise<Response<NotificationMutationResult>> => {
  try {
    const { data } = await sharedBackend.post<NotificationMutationResult>("/notifications/read-all");

    return {
      data,
      error: null,
      status: 200,
      message: "Notifications marked as read.",
    };
  } catch (error: any) {
    return buildResponseError<NotificationMutationResult>(error);
  }
};

export type RegistrySearchPayload = {
  query: string;
  category?: string;
  status?: ItemStatus;
  serial_number?: string;
  limit?: number;
  offset?: number;
};

export const searchRegistry = async (
  payload: RegistrySearchPayload,
): Promise<PaginatedResponse<RegistrySearchItem[]>> => {
  try {
    const { data } = await sharedBackend.post<PaginatedResponse<RegistrySearchItem[]>>("/registry/search", payload);
    return data;
  } catch (error: any) {
    return buildPaginatedError<RegistrySearchItem[]>(error, []);
  }
};

export type ItemsAnalytics = {
  totals: { total: number; safe: number; stolen: number; unknown: number };
  ratios: { safe: number; stolen: number; unknown: number };
  last_updated_at: string | null;
  recent: { added_last_30d: number; stolen_last_30d: number };
  top_categories: { category: string; count: number }[];
  recent_items: {
    id: string;
    name: string;
    status: ItemStatus;
    category: string | null;
    created_at: string;
    image_url: string | null;
    serial_number: string;
  }[];
};

export const getItemsAnalytics = async (): Promise<Response<ItemsAnalytics>> => {
  try {
    const { data } = await sharedBackend.get<ItemsAnalytics>("/properties/analytics");
    return {
      data,
      error: null,
      status: 200,
      message: "Analytics fetched successfully.",
    };
  } catch (error: any) {
    return {
      data: {
        totals: { total: 0, safe: 0, stolen: 0, unknown: 0 },
        ratios: { safe: 0, stolen: 0, unknown: 0 },
        last_updated_at: null,
        recent: { added_last_30d: 0, stolen_last_30d: 0 },
        top_categories: [],
        recent_items: [],
      },
      error: { message: getErrorMessage(error) },
      status: error?.response?.status,
      message: getErrorMessage(error),
    };
  }
};

export const getSharedProfile = async (): Promise<Response<SharedUserProfileRecord>> => {
  try {
    const { data } = await sharedBackend.get<SharedUserProfileRecord>("/profile");
    return {
      data,
      error: null,
      status: 200,
      message: "Profile fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<SharedUserProfileRecord>(error);
  }
};

export const getReferralProfile = async (): Promise<Response<ReferralProfileRecord>> => {
  try {
    const { data } = await sharedBackend.get<ReferralProfileRecord>("/referrals/me");
    return {
      data,
      error: null,
      status: 200,
      message: "Referral profile fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<ReferralProfileRecord>(error);
  }
};

export const getWalletSummary = async (
  authToken?: string,
): Promise<Response<WalletSummaryRecord>> => {
  try {
    const { data } = await sharedBackend.get<WalletSummaryRecord>("/wallet", authToken ? {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    } : undefined);
    return {
      data,
      error: null,
      status: 200,
      message: "Wallet fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<WalletSummaryRecord>(error);
  }
};

export const getWalletTransactions = async (params?: {
  limit?: number;
  offset?: number;
  type?: WalletTransactionType;
}, authToken?: string): Promise<PaginatedResponse<WalletTransactionRecord[]>> => {
  try {
    const requestParams: Record<string, string | number> = {};

    if (typeof params?.limit === "number") {
      requestParams.limit = params.limit;
    }

    if (typeof params?.offset === "number") {
      requestParams.offset = params.offset;
    }

    if (params?.type) {
      requestParams.type = params.type;
    }

    const { data } = await sharedBackend.get<PaginatedResponse<WalletTransactionRecord[]>>(
      "/wallet/transactions",
      {
        headers: authToken
          ? {
              Authorization: `Bearer ${authToken}`,
            }
          : undefined,
        params: requestParams,
      },
    );
    return {
      data: Array.isArray(data?.data) ? data.data : [],
      error: data?.error ?? null,
      status: data?.status ?? 200,
      message: data?.message ?? "Wallet transactions fetched successfully.",
      count: typeof data?.count === "number" ? data.count : 0,
      next: data?.next ?? "",
      previous: data?.previous ?? "",
    };
  } catch (error: any) {
    return buildPaginatedError<WalletTransactionRecord[]>(error, []);
  }
};

export const transferWalletCredits = async (
  payload: WalletTransferPayload,
  authToken?: string,
): Promise<Response<WalletTransferResult>> => {
  try {
    const { data } = await sharedBackend.post<WalletTransferResult>("/wallet/transfer", payload, authToken ? {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    } : undefined);
    return {
      data,
      error: null,
      status: 200,
      message: "Transfer completed successfully.",
    };
  } catch (error: any) {
    return buildResponseError<WalletTransferResult>(error);
  }
};

export const getReferralSummary = async (
  authToken?: string,
): Promise<Response<ReferralSummaryRecord>> => {
  try {
    const { data } = await sharedBackend.get<ReferralSummaryRecord>("/referrals", authToken ? {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    } : undefined);
    return {
      data,
      error: null,
      status: 200,
      message: "Referral summary fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<ReferralSummaryRecord>(error);
  }
};

export const getReferralLink = async (authToken?: string): Promise<
  Response<Pick<ReferralProfileRecord, "referralCode" | "shareableLink" | "deepLink">>
> => {
  try {
    const { data } = await sharedBackend.get<
      Pick<ReferralProfileRecord, "referralCode" | "shareableLink" | "deepLink">
    >("/referrals/link", authToken ? {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    } : undefined);
    return {
      data,
      error: null,
      status: 200,
      message: "Referral link fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<
      Pick<ReferralProfileRecord, "referralCode" | "shareableLink" | "deepLink">
    >(error);
  }
};

export const attachReferralCode = async (
  payload: {
    referralCode: string;
    deviceInstallId?: string | null;
  },
  authToken?: string,
): Promise<Response<ReferralAttachResult>> => {
  try {
    const { data } = await sharedBackend.post<ReferralAttachResult>("/referrals/attach", {
      referralCode: payload.referralCode,
      deviceInstallId: payload.deviceInstallId ?? null,
    }, authToken ? {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    } : undefined);
    return {
      data,
      error: null,
      status: 200,
      message: "Referral code attached successfully.",
    };
  } catch (error: any) {
    return buildResponseError<ReferralAttachResult>(error);
  }
};

export const updateSharedProfile = async (
  profileData: SharedUserProfileWritePayload,
): Promise<Response<SharedUserProfileRecord>> => {
  try {
    const { data } = await sharedBackend.put<SharedUserProfileRecord>("/profile", profileData);
    return {
      data,
      error: null,
      status: 200,
      message: data?.message || "Profile updated successfully.",
    };
  } catch (error: any) {
    return buildResponseError<SharedUserProfileRecord>(error);
  }
};

export const startPropertyCheckout = async (
  payload: PropertyCheckoutPayload,
  authToken?: string,
): Promise<Response<PropertyCheckoutResult>> => {
  try {
    const { data, status } = await sharedBackend.post<PropertyCheckoutResult>(
      "/property-checkout-sessions",
      payload,
      authToken
        ? {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          }
        : undefined,
    );
    return {
      data,
      error: null,
      status,
      message:
        data.mode === "payment"
          ? "Property checkout created. Continue to payment."
          : "Property registered successfully.",
    };
  } catch (error: any) {
    return buildResponseError<PropertyCheckoutResult>(error);
  }
};

export const verifyPropertyCheckout = async (
  reference: string,
  authToken?: string,
): Promise<Response<PropertyCheckoutVerificationResult>> => {
  try {
    const { data } = await sharedBackend.get<PropertyCheckoutVerificationResult>(
      "/payments/paystack/verify",
      {
        headers: authToken
          ? {
              Authorization: `Bearer ${authToken}`,
            }
          : undefined,
        params: { reference },
      },
    );
    return {
      data,
      error: null,
      status: 200,
      message: data.outcome === "completed" ? "Payment verified successfully." : data.message,
    };
  } catch (error: any) {
    return buildResponseError<PropertyCheckoutVerificationResult>(error);
  }
};

export const deleteAccount = async (
  payload?: { reason?: string },
): Promise<Response<{ deleted: boolean; user_id: string }>> => {
  try {
    const { data } = await sharedBackend.delete<{
      deleted: boolean;
      user_id: string;
      clerk_deleted?: boolean;
      warning?: string | null;
      message?: string;
    }>("/account", { data: payload });
    return {
      data: {
        deleted: data.deleted,
        user_id: data.user_id,
      },
      error: null,
      status: 200,
      message: data.warning || data.message || "Account deleted successfully.",
    };
  } catch (error: any) {
    return buildResponseError(error);
  }
};

export const getStolenReports = async (params?: {
  propertyId?: string;
}): Promise<Response<StolenReportRecord[]>> => {
  try {
    const { data } = await sharedBackend.get<StolenReportRecord[]>("/stolen-reports", {
      params: params?.propertyId ? { propertyId: params.propertyId } : undefined,
    });

    return {
      data: Array.isArray(data) ? data : [],
      error: null,
      status: 200,
      message: "Stolen reports fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<StolenReportRecord[]>(error, []);
  }
};

export const createStolenReport = async (
  payload: StolenReportCreatePayload,
): Promise<Response<StolenReportRecord>> => {
  try {
    const { data } = await sharedBackend.post<StolenReportRecord>("/stolen-reports", payload);

    return {
      data,
      error: null,
      status: 201,
      message: "Stolen report filed.",
    };
  } catch (error: any) {
    return buildResponseError<StolenReportRecord>(error);
  }
};

export const getAccountContext = async (): Promise<Response<AccountContextResponse>> => {
  try {
    const { data } = await sharedBackend.get<AccountContextResponse>("/account-context");

    return {
      data,
      error: null,
      status: 200,
      message: "Account context fetched successfully.",
    };
  } catch (error: any) {
    return buildResponseError<AccountContextResponse>(error);
  }
};

export const renewPropertyCheckout = async (payload: {
  property_id: string;
  plan_code: PropertyPlanCode;
}): Promise<Response<PropertyCheckoutResult>> => {
  try {
    const { data, status } = await sharedBackend.post<PropertyCheckoutResult>(
      "/property-checkout-sessions/renew",
      payload,
    );
    return {
      data,
      error: null,
      status,
      message: data.mode === "payment" ? "Renewal created. Continue to payment." : "Plan renewed.",
    };
  } catch (error: any) {
    return buildResponseError<PropertyCheckoutResult>(error);
  }
};
