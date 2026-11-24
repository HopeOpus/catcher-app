import type { PaginatedResponse } from "@/types/api-generics";

export type ItemStatus = "safe" | "stolen" | "unknown";

export type PropertyType =
  | "Vehicle"
  | "Electronics"
  | "Jewelry"
  | "Document"
  | "Other";

export type PropertyStatus = "Active" | "Flagged" | "Stolen";

export type PropertyPlanCode = "free" | "monthly" | "yearly";

export type PropertyCheckoutPaymentMethod = "cash" | "wallet";

export type PaymentCurrency = "NGN";

export type PropertyCoverageStatus =
  | "scheduled"
  | "active"
  | "grace"
  | "archived"
  | "cancelled";

export type PropertyPhotoRecord = {
  id: string;
  file_name: string;
  file_url: string;
  cloudinary_public_id?: string | null;
};

export type PropertyRecord = {
  id: string;
  user_id: string;
  name: string;
  type: PropertyType;
  serial_number: string;
  description: string | null;
  date_registered: string;
  status: PropertyStatus;
  photo_url: string | null;
  photo_urls: string[];
  property_photos: PropertyPhotoRecord[];
  /** Identifies the public verification page its QR code opens. Null when inactive; absent on older backends. */
  verification_slug?: string | null;
  certificate_available?: boolean;
  created_at: string;
  updated_at: string;
};

export type PropertyWritePayload = Partial<PropertyRecord>;

export type PropertySummaryRecord = {
  id: string;
  name: string;
  type: PropertyType;
  serialNumber: string;
  photoUrl: string | null;
  dateRegistered: string | null;
};

export type PropertyCoverageRecord = {
  id: string;
  propertyId: string;
  userId: string;
  planCode: PropertyPlanCode;
  planName: string;
  priceNgnKobo: number;
  currency: PaymentCurrency;
  status: PropertyCoverageStatus;
  startsAt: string;
  expiresAt: string | null;
  graceEndsAt: string | null;
  archivedAt: string | null;
  paystackReference: string | null;
  createdAt: string;
  updatedAt: string;
  property?: PropertySummaryRecord | null;
};

export type BillingReceiptRecord = {
  id: string;
  receiptNumber: string;
  coverageId: string;
  checkoutSessionId: string | null;
  paymentEventLogId: string | null;
  userId: string;
  propertyId: string;
  reference: string | null;
  planCode: PropertyPlanCode;
  planName: string;
  amountKobo: number;
  currency: PaymentCurrency;
  startsAt: string;
  expiresAt: string | null;
  issuedAt: string;
  createdAt: string;
  updatedAt: string;
  transactionStatus?: string | null;
  property?: PropertySummaryRecord | null;
  coverage?: Pick<
    PropertyCoverageRecord,
    "id" | "planCode" | "planName" | "status" | "startsAt" | "expiresAt" | "graceEndsAt"
  > | null;
};

export type BillingReceiptListItemRecord = {
  id: string;
  receiptNumber: string;
  propertyId: string;
  propertyName: string;
  propertyType: PropertyType;
  propertySerialNumber: string;
  propertyPhotoUrl: string | null;
  reference: string | null;
  planCode: PropertyPlanCode;
  planName: string;
  amountKobo: number;
  currency: PaymentCurrency;
  startsAt: string;
  expiresAt: string | null;
  issuedAt: string;
  createdAt: string;
  updatedAt: string;
  transactionStatus: string | null;
  processingOutcome: string | null;
};

export type PropertyCoverageListItemRecord = {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyType: PropertyType;
  propertySerialNumber: string;
  propertyPhotoUrl: string | null;
  propertyDateRegistered: string;
  planCode: PropertyPlanCode;
  planName: string;
  priceNgnKobo: number;
  currency: PaymentCurrency;
  status: PropertyCoverageStatus;
  startsAt: string;
  expiresAt: string | null;
  graceEndsAt: string | null;
  archivedAt: string | null;
  paystackReference: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PropertyCheckoutPayload = {
  name: string;
  serial_number: string;
  type: PropertyType;
  plan_code: PropertyPlanCode;
  payment_method?: PropertyCheckoutPaymentMethod;
  description?: string | null;
  status?: PropertyStatus;
  photo_url?: string | null;
  photo_urls?: string[];
  date_registered?: string | null;
};

export type PropertyCheckoutResult =
  | {
      mode: "free";
      checkoutSessionId: string;
      propertyId: string;
      coverageId: string;
    }
  | {
      mode: "payment";
      checkoutSessionId: string;
      reference: string;
      authorizationUrl: string;
    }
  | {
      mode: "wallet";
      checkoutSessionId: string;
      propertyId: string;
      coverageId: string;
      debitedCredits: number;
      remainingWalletCredits: number;
      receiptNumber: string | null;
    };

export type PropertyCheckoutVerificationResult =
  | {
      outcome: "completed";
      checkoutSessionId: string;
      propertyId: string;
      coverageId: string;
      coverage?: PropertyCoverageRecord | null;
      billingReceipt?: BillingReceiptRecord | null;
    }
  | {
      outcome: "failed" | "pending" | "review" | "not_found";
      checkoutSessionId?: string;
      message: string;
    };

export type CheckoutArtifactsSnapshot = {
  checkoutSessionId: string | null;
  property: PropertySummaryRecord;
  coverage: PropertyCoverageRecord | null;
  billingReceipt: BillingReceiptRecord | null;
  settledAt: string;
};

export type SharedUserProfileSnapshot = {
  name: string;
  email: string;
  profileImageUrl: string | null;
  phoneNumber: string | null;
  nextOfKinEmail: string | null;
  nextOfKinPhone: string | null;
};

export type SharedUserProfileRecord = {
  profile: SharedUserProfileSnapshot;
  profileComplete: boolean;
  missingFields: string[];
  message?: string;
};

export type SharedUserProfileWritePayload = Partial<SharedUserProfileSnapshot>;

export type RegistrySearchItem = {
  id: string;
  user_id: string;
  name: string;
  serial_number: string;
  category: string | null;
  status: ItemStatus;
  description: string | null;
  owner: string | null;
  email: string | null;
  phone: string | null;
  image_url: string | null;
  images: string[] | null;
  created_at: string;
  updated_at: string;
  owner_avatar_url?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  registrar_name?: string | null;
  registrar_nin?: string | null;
  registrar_email?: string | null;
  registrar_phone?: string | null;
};

export type ReferralProfileRecord = {
  referralCode: string;
  shareableLink: string;
  deepLink: string;
  qualifiedReferralCount: number;
  milestones: {
    milestone5AwardedAt: string | null;
    milestone20AwardedAt: string | null;
    milestone100AwardedAt: string | null;
    ambassadorBadgeAwardedAt: string | null;
  };
};

export type ReferralAttachResult = {
  status: "attached" | "already_attached";
  referralCode: string;
  relationshipId: string;
  referrerUserId: string;
  fraudReviewStatus?: "clear" | "flagged" | "blocked";
  fraudReviewReason?: string | null;
};

export type WalletTransactionType =
  | "referralBonus"
  | "milestoneBonus"
  | "promotionBonus"
  | "giftReceived"
  | "giftSent"
  | "registrationSpend"
  | "premiumFeatureSpend"
  | "theftAlertBoostSpend"
  | "expiryDebit"
  | "adminAdjustment"
  | "manualGrant"
  | "manualReversal"
  | "transferReversal"
  | "registrationRefund";

export type WalletTransactionDirection = "credit" | "debit";

export type WalletTransactionRecord = {
  id: string;
  type: WalletTransactionType;
  direction: WalletTransactionDirection;
  amountCredits: number;
  balanceAfterCredits: number;
  description: string | null;
  referenceType: string | null;
  referenceId: string | null;
  expiresAt: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
};

export type WalletSnapshot = {
  walletId: string;
  currentBalanceCredits: number;
  availableBalanceCredits: number;
  pendingBalanceCredits: number;
  scheduledExpiringCredits: number;
  expiringWindowDays: number;
  lifetimeEarnedCredits: number;
  lifetimeSpentCredits: number;
  lifetimeExpiredCredits: number;
  lifetimeTransferredInCredits: number;
  lifetimeTransferredOutCredits: number;
  lastTransactionAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReferralNextMilestoneRecord = {
  target: number;
  rewardCredits: number;
  badgeName: string | null;
  referralsRemaining: number;
};

export type ReferralSourceRecord = {
  relationshipId: string;
  referrerUserId: string;
  referralCodeUsed: string;
  status: "attached" | "qualified" | "rewarded" | "rejected";
  fraudReviewStatus: "clear" | "flagged" | "blocked";
  fraudReviewReason: string | null;
  attachedAt: string;
  qualifiedAt: string | null;
  rewardedAt: string | null;
};

export type ReferralSummaryRecord = ReferralProfileRecord & {
  nextMilestone: ReferralNextMilestoneRecord | null;
  referralSource: ReferralSourceRecord | null;
  badgeStatus: {
    catcherAmbassador: boolean;
    awardedAt: string | null;
  };
};

export type WalletSummaryRecord = {
  wallet: WalletSnapshot;
  referral: Omit<ReferralSummaryRecord, "badgeStatus">;
  badgeStatus: ReferralSummaryRecord["badgeStatus"];
};

export type AppNotificationType =
  | "PaymentReceived"
  | "PaymentFailed"
  | "CoverageExpiring"
  | "GraceStarted"
  | "PropertyArchived"
  | "PropertyRestored"
  | "StolenReportUpdated"
  | "ReferralSignupDetected"
  | "ReferralSuccessful"
  | "ReferralMilestoneReached"
  | "CreditsReceived"
  | "CreditsTransferred"
  | "CreditsExpiringSoon"
  | "CreditsExpired"
  | "AmbassadorBadgeEarned";

export type AppNotificationStatus = "unread" | "read" | "archived";

export type AppNotificationRecord = {
  id: string;
  type: AppNotificationType;
  title: string;
  message: string;
  linkPath: string | null;
  status: AppNotificationStatus;
  createdAt: string;
  readAt: string | null;
  archivedAt: string | null;
  propertyId: string | null;
  coverageId: string | null;
  stolenReportId: string | null;
  paymentEventLogId: string | null;
  propertyName: string | null;
  planName: string | null;
  paymentReference: string | null;
  payload: Record<string, unknown> | null;
};

export type NotificationListResponse = PaginatedResponse<AppNotificationRecord[]> & {
  unreadCount: number;
};

export type NotificationMutationResult = {
  id?: string;
  status?: AppNotificationStatus;
  readAt?: string | null;
  archivedAt?: string | null;
  updatedCount?: number;
};

export type WalletTransferPayload = {
  amountCredits: number;
  recipientEmail?: string | null;
  recipientReferralCode?: string | null;
  note?: string | null;
};

export type WalletTransferResult = {
  transferId: string;
  amountCredits: number;
  senderBalanceCredits: number;
  recipientBalanceCredits: number;
  recipientUserId: string;
  note: string | null;
};

export type StolenReportStatus = "Reported" | "UnderInvestigation" | "Resolved";

export type StolenReportRecord = {
  id: string;
  user_id: string;
  property_id: string;
  property_name: string;
  serial_number: string;
  date_reported: string;
  location: string;
  description: string | null;
  status: StolenReportStatus;
  status_label: string;
  evidence_urls: string[];
  created_at: string;
  updated_at: string;
};

export type StolenReportCreatePayload = {
  property_id: string;
  location: string;
  description?: string | null;
  date_reported?: string | null;
  evidence_urls?: string[];
};

export type BusinessMemberRole = "owner" | "admin" | "member" | "viewer";
export type BusinessVerificationStatus = "unsubmitted" | "pending" | "verified" | "rejected";

export const BUSINESS_ROLE_LABELS: Record<BusinessMemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

export const BUSINESS_VERIFICATION_LABELS: Record<BusinessVerificationStatus, string> = {
  unsubmitted: "Documents needed",
  pending: "Under review",
  verified: "Verified",
  rejected: "Rejected",
};

export type AccountContextResponse = {
  personal: { name: string; email: string };
  active:
    | { kind: "personal" }
    | {
        kind: "business";
        businessId: string;
        name: string;
        logoUrl: string | null;
        role: BusinessMemberRole;
        verificationStatus: BusinessVerificationStatus;
        canManageMembers: boolean;
      };
  businesses: Array<{
    businessId: string;
    name: string;
    logoUrl: string | null;
    role: BusinessMemberRole;
    verificationStatus: BusinessVerificationStatus;
  }>;
};
