import type { PropertyListStatus } from "@/lib/property-dto";
import type { AppNotificationStatus, WalletTransactionType } from "@/types/mobile-api";
import { useSession } from "@/contexts/session-context";
import { useAuth } from "@clerk/expo";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  renewPropertyCheckout,
  createStolenReport,
  getAccountContext,
  getStolenReports,
  archiveNotification,
  deleteProperty,
  getBillingReceipts,
  getBillingReceipt,
  getCoverage,
  getCurrentUser,
  getItemsAnalytics,
  getNotifications,
  getProperties,
  getPropertyCoverages,
  getProperty,
  getReferralLink,
  getReferralSummary,
  getSharedProfile,
  getWalletSummary,
  getWalletTransactions,
  markAllNotificationsRead,
  markNotificationAsRead,
  RegistrySearchPayload,
  searchRegistry,
  startPropertyCheckout,
  transferWalletCredits,
  updateProperty,
  updateSharedProfile,
  verifyPropertyCheckout,
  emailPropertyCertificate,
} from "./api";

export const QUERY_KEYS = {
  getCurrentUser: "getCurrentUser",
  getSharedProfile: "getSharedProfile",
  getWalletSummary: "getWalletSummary",
  getWalletTransactions: "getWalletTransactions",
  getNotifications: "getNotifications",
  getReferralSummary: "getReferralSummary",
  getReferralLink: "getReferralLink",
  getProperties: "getProperties",
  getProperty: "getProperty",
  getCoverage: "getCoverage",
  getBillingReceipt: "getBillingReceipt",
  getBillingReceipts: "getBillingReceipts",
  getPropertyCoverages: "getPropertyCoverages",
  updateSharedProfile: "updateSharedProfile",
  searchRegistry: "searchRegistry",
  getItemsAnalytics: "getItemsAnalytics",
  startPropertyCheckout: "startPropertyCheckout",
  verifyPropertyCheckout: "verifyPropertyCheckout",
  updateProperty: "updateProperty",
  deleteProperty: "deleteProperty",
  transferWalletCredits: "transferWalletCredits",
  getStolenReports: "getStolenReports",
  getAccountContext: "getAccountContext",
} as const;

export const useGetCurrentUser = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.getCurrentUser],
    queryFn: getCurrentUser,
  });
};

export const useGetSharedProfile = () => {
  const { user, isLoading } = useSession();
  return useQuery({
    queryKey: [QUERY_KEYS.getSharedProfile],
    queryFn: getSharedProfile,
    staleTime: 1000 * 60 * 5,
    enabled: !isLoading && Boolean(user?.id),
  });
};

export const useGetWalletSummary = () => {
  const { user, isLoading } = useSession();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: [QUERY_KEYS.getWalletSummary],
    queryFn: async () => {
      const token = await getToken({ skipCache: true });
      return getWalletSummary(token ?? undefined);
    },
    staleTime: 1000 * 60,
    enabled: !isLoading && isLoaded && !!isSignedIn && Boolean(user?.id),
  });
};

export const useGetWalletTransactions = (params?: {
  limit?: number;
  offset?: number;
  type?: WalletTransactionType;
}) => {
  const { user, isLoading } = useSession();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: [QUERY_KEYS.getWalletTransactions, params],
    queryFn: async () => {
      const token = await getToken({ skipCache: true });
      return getWalletTransactions(params, token ?? undefined);
    },
    enabled: !isLoading && isLoaded && !!isSignedIn && Boolean(user?.id),
  });
};

export const useGetNotifications = (params?: {
  limit?: number;
  offset?: number;
  status?: AppNotificationStatus | "all";
}) => {
  const { user, isLoading } = useSession();
  return useQuery({
    queryKey: [QUERY_KEYS.getNotifications, params],
    queryFn: () => getNotifications(params),
    staleTime: 1000 * 30,
    enabled: !isLoading && Boolean(user?.id),
  });
};

export const useGetReferralSummary = () => {
  const { user, isLoading } = useSession();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: [QUERY_KEYS.getReferralSummary],
    queryFn: async () => {
      const token = await getToken({ skipCache: true });
      return getReferralSummary(token ?? undefined);
    },
    staleTime: 1000 * 60,
    enabled: !isLoading && isLoaded && !!isSignedIn && Boolean(user?.id),
  });
};

export const useGetReferralLink = () => {
  const { user, isLoading } = useSession();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: [QUERY_KEYS.getReferralLink],
    queryFn: async () => {
      const token = await getToken({ skipCache: true });
      return getReferralLink(token ?? undefined);
    },
    staleTime: 1000 * 60 * 5,
    enabled: !isLoading && isLoaded && !!isSignedIn && Boolean(user?.id),
  });
};

export const useUpdateSharedProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.updateSharedProfile],
    mutationFn: updateSharedProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getSharedProfile] });
    },
  });
};

export const useGetProperties = (params?: {
  limit?: number;
  offset?: number;
  status?: PropertyListStatus;
  query?: string;
}) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getProperties, params],
    queryFn: () => getProperties(params),
  });
};

export const useInfiniteProperties = (
  pageSize = 20,
  filters?: { status?: PropertyListStatus; query?: string },
) => {
  return useInfiniteQuery({
    queryKey: [QUERY_KEYS.getProperties, { pageSize, ...filters }],
    queryFn: ({ pageParam = 0 }) =>
      getProperties({ limit: pageSize, offset: pageParam, ...filters }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const fetched = allPages.reduce((acc, p) => acc + (p.data?.length || 0), 0);
      const total = lastPage.count ?? 0;
      return fetched < total ? fetched : undefined;
    },
  });
};

export const useGetProperty = (id: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getProperty, id],
    queryFn: () => getProperty(id),
    enabled: Boolean(id),
  });
};

export const useGetCoverage = (coverageId: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getCoverage, coverageId],
    queryFn: () => getCoverage(coverageId),
    enabled: Boolean(coverageId),
    staleTime: 1000 * 60 * 5,
  });
};

export const useGetBillingReceipt = (receiptNumber: string) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getBillingReceipt, receiptNumber],
    queryFn: () => getBillingReceipt(receiptNumber),
    enabled: Boolean(receiptNumber),
    staleTime: 1000 * 60 * 5,
  });
};

export const useGetBillingReceipts = (params?: {
  limit?: number;
  propertyId?: string;
}) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getBillingReceipts, params],
    queryFn: () => getBillingReceipts(params),
    staleTime: 1000 * 60 * 5,
  });
};

export const useGetPropertyCoverages = (params?: {
  limit?: number;
  propertyId?: string;
}) => {
  return useQuery({
    queryKey: [QUERY_KEYS.getPropertyCoverages, params],
    queryFn: () => getPropertyCoverages(params),
    staleTime: 1000 * 60 * 5,
  });
};

export const useUpdateProperty = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.updateProperty],
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateProperty>[1] }) =>
      updateProperty(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperty, variables.id] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getItemsAnalytics] });
    },
  });
};

export const useDeleteProperty = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.deleteProperty],
    mutationFn: (id: string) => deleteProperty(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getItemsAnalytics] });
    },
  });
};

export const useSearchRegistry = () => {
  return useMutation({
    mutationKey: [QUERY_KEYS.searchRegistry],
    mutationFn: (params: RegistrySearchPayload) => searchRegistry(params),
  });
};

export const useGetItemsAnalytics = () => {
  return useQuery({
    queryKey: [QUERY_KEYS.getItemsAnalytics],
    queryFn: getItemsAnalytics,
  });
};

export const useStartPropertyCheckout = () => {
  const queryClient = useQueryClient();
  const { getToken } = useAuth();
  return useMutation({
    mutationKey: [QUERY_KEYS.startPropertyCheckout],
    mutationFn: async (payload: Parameters<typeof startPropertyCheckout>[0]) => {
      const token = await getToken({ skipCache: true });
      return startPropertyCheckout(payload, token ?? undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
    },
  });
};

export const useVerifyPropertyCheckout = () => {
  const queryClient = useQueryClient();
  const { getToken } = useAuth();
  return useMutation({
    mutationKey: [QUERY_KEYS.verifyPropertyCheckout],
    mutationFn: async (reference: string) => {
      const token = await getToken({ skipCache: true });
      return verifyPropertyCheckout(reference, token ?? undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
    },
  });
};

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.deleteProperty, "account"],
    mutationFn: (payload?: { reason?: string }) => import("./api").then((m) => m.deleteAccount(payload)),
    onSuccess: () => {
      queryClient.clear();
    },
  });
};

export const useTransferWalletCredits = () => {
  const queryClient = useQueryClient();
  const { getToken } = useAuth();
  return useMutation({
    mutationKey: [QUERY_KEYS.transferWalletCredits],
    mutationFn: async (payload: Parameters<typeof transferWalletCredits>[0]) => {
      const token = await getToken({ skipCache: true });
      return transferWalletCredits(payload, token ?? undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getWalletSummary] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getWalletTransactions] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getReferralSummary] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getNotifications] });
    },
  });
};

export const useMarkNotificationAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.getNotifications, "read"],
    mutationFn: (notificationId: string) => markNotificationAsRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getNotifications] });
    },
  });
};

export const useArchiveNotification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.getNotifications, "archive"],
    mutationFn: (notificationId: string) => archiveNotification(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getNotifications] });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [QUERY_KEYS.getNotifications, "read-all"],
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getNotifications] });
    },
  });
};

export const useGetStolenReports = (params?: { propertyId?: string }) => {
  const { user, isLoading } = useSession();
  return useQuery({
    queryKey: [QUERY_KEYS.getStolenReports, params?.propertyId ?? "all"],
    queryFn: () => getStolenReports(params),
    enabled: !isLoading && Boolean(user?.id),
  });
};

export const useCreateStolenReport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStolenReport,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getStolenReports] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperties] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getProperty] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getItemsAnalytics] });
    },
  });
};

export const useGetAccountContext = () => {
  const { user, isLoading } = useSession();
  return useQuery({
    queryKey: [QUERY_KEYS.getAccountContext],
    queryFn: getAccountContext,
    staleTime: 1000 * 60,
    enabled: !isLoading && Boolean(user?.id),
  });
};

export const useRenewPropertyCheckout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: renewPropertyCheckout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getPropertyCoverages] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.getCoverage] });
    },
  });
};

export const useEmailPropertyCertificate = () => {
  return useMutation({ mutationFn: emailPropertyCertificate });
};
