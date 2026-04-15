import StackHeader from "@/components/header.stack";
import {
  decodeSnapshotParam,
  encodeSnapshotParam,
  formatCoverageDate,
  formatNgnFromKobo,
} from "@/lib/checkout-artifacts";
import { useThemedColors } from "@/hooks/useThemedColors";
import { useGetCoverage } from "@/services/api-hooks";
import type { CheckoutArtifactsSnapshot, PropertyCoverageStatus } from "@/types/mobile-api";
import { useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo } from "react";
import { Pressable, ScrollView, Text, View, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const coverageStatusTone: Record<
  PropertyCoverageStatus,
  { label: string; color: string; bg: string; border: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  active: { label: "Active", color: "#10b981", bg: "bg-emerald-500/10", border: "border-emerald-500/30", icon: "shield-checkmark" },
  scheduled: { label: "Scheduled", color: "#3b82f6", bg: "bg-sky-500/10", border: "border-sky-500/30", icon: "time" },
  grace: { label: "Grace Period", color: "#f59e0b", bg: "bg-amber-500/10", border: "border-amber-500/30", icon: "hourglass" },
  archived: { label: "Archived", color: "#6b7280", bg: "bg-slate-500/10", border: "border-slate-500/30", icon: "archive" },
  cancelled: { label: "Cancelled", color: "#ef4444", bg: "bg-red-500/10", border: "border-red-500/30", icon: "close-circle" },
};

const SectionCard: React.FC<{
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  children: React.ReactNode;
  theme: string;
}> = ({ title, icon, iconColor, children, theme }) => (
  <View className="rounded-2xl overflow-hidden border border-border/30 mb-4">
    <BlurView intensity={theme === "dark" ? 20 : 40} tint={theme === "dark" ? "dark" : "light"} style={{ padding: 18 }}>
      <View className="flex-row items-center mb-4">
        <View className="w-8 h-8 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: `${iconColor}15` }}>
          <Ionicons name={icon} size={16} color={iconColor} />
        </View>
        <Text className="text-base font-semibold text-foreground">{title}</Text>
      </View>
      {children}
    </BlurView>
  </View>
);

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View className="flex-row justify-between items-start py-2 border-b border-border/20 last:border-b-0">
    <Text className="text-xs text-muted-foreground uppercase tracking-wide">{label}</Text>
    <Text className="text-sm font-medium text-foreground text-right max-w-[60%]">{value}</Text>
  </View>
);

export default function CoverageDetailScreen() {
  const { coverageId, snapshot } = useLocalSearchParams<{ coverageId: string; snapshot?: string }>();
  const { theme, colors } = useThemedColors();
  const queryClient = useQueryClient();

  const decodedSnapshot = useMemo(
    () => decodeSnapshotParam<CheckoutArtifactsSnapshot>(snapshot),
    [snapshot],
  );
  const { data: coverageResponse } = useGetCoverage(coverageId ?? "");

  useEffect(() => {
    if (decodedSnapshot?.coverage?.id) {
      queryClient.setQueryData(["getCoverage", decodedSnapshot.coverage.id], decodedSnapshot.coverage);
    }

    if (decodedSnapshot?.billingReceipt?.receiptNumber) {
      queryClient.setQueryData(
        ["getBillingReceipt", decodedSnapshot.billingReceipt.receiptNumber],
        decodedSnapshot.billingReceipt,
      );
    }
  }, [decodedSnapshot, queryClient]);

  const coverage =
    coverageResponse?.data ??
    (queryClient.getQueryData(["getCoverage", coverageId]) as CheckoutArtifactsSnapshot["coverage"]) ??
    decodedSnapshot?.coverage ??
    null;
  const property = coverage?.property ?? decodedSnapshot?.property ?? null;
  const receipt = decodedSnapshot?.billingReceipt ?? null;

  if (!coverage || !property) {
    return (
      <SafeAreaView className={`flex-1 ${theme} bg-background`}>
        <StackHeader title="Coverage" />
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="shield-outline" size={42} color={colors.mutedForeground} />
          <Text className="text-lg font-semibold text-foreground mt-4">Coverage details unavailable</Text>
          <Text className="text-sm text-muted-foreground text-center mt-2">
            We could not load this coverage snapshot yet.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-6 px-5 py-3 rounded-xl border border-border/50"
          >
            <Text className="text-sm font-medium text-foreground">Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const tone = coverageStatusTone[coverage.status];

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`} edges={["bottom"]}>
      <StackHeader title="Coverage Details" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        <View className="rounded-3xl overflow-hidden border border-border/30 mt-2 mb-5">
          <LinearGradient
            colors={theme === "dark" ? ["#0f172a", "#111827"] : ["#ecfeff", "#eef2ff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20 }}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xs uppercase tracking-[2px] text-muted-foreground mb-2">
                  Property Coverage
                </Text>
                <Text className="text-2xl font-bold text-foreground">{coverage.planName}</Text>
                <Text className="text-sm text-muted-foreground mt-1">
                  {property.name} • {property.type}
                </Text>
              </View>
              <View className={`px-3 py-2 rounded-full border ${tone.bg} ${tone.border}`}>
                <View className="flex-row items-center">
                  <Ionicons name={tone.icon} size={13} color={tone.color} />
                  <Text className="text-[11px] font-semibold ml-1.5" style={{ color: tone.color }}>
                    {tone.label}
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row mt-5 gap-3">
              <View className="flex-1 rounded-2xl bg-black/5 dark:bg-white/5 p-4">
                <Text className="text-[11px] uppercase tracking-wide text-muted-foreground">Amount</Text>
                <Text className="text-lg font-semibold text-foreground mt-1">
                  {formatNgnFromKobo(coverage.priceNgnKobo)}
                </Text>
              </View>
              <View className="flex-1 rounded-2xl bg-black/5 dark:bg-white/5 p-4">
                <Text className="text-[11px] uppercase tracking-wide text-muted-foreground">Reference</Text>
                <Text className="text-sm font-medium text-foreground mt-1" numberOfLines={1}>
                  {coverage.paystackReference || "Free activation"}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <SectionCard title="Covered Property" icon="cube-outline" iconColor="#6366f1" theme={theme}>
          <View className="flex-row">
            <View className="w-16 h-16 rounded-2xl overflow-hidden bg-muted/40 items-center justify-center mr-4">
              {property.photoUrl ? (
                <Image source={{ uri: property.photoUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              ) : (
                <Ionicons name="image-outline" size={22} color={colors.mutedForeground} />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-foreground">{property.name}</Text>
              <Text className="text-sm text-muted-foreground mt-1">{property.type}</Text>
              <Text className="text-xs text-muted-foreground mt-2">Serial: {property.serialNumber}</Text>
            </View>
          </View>
        </SectionCard>

        <SectionCard title="Coverage Window" icon="calendar-outline" iconColor="#10b981" theme={theme}>
          <InfoRow label="Starts" value={formatCoverageDate(coverage.startsAt)} />
          <InfoRow label="Expires" value={formatCoverageDate(coverage.expiresAt)} />
          <InfoRow label="Grace Ends" value={formatCoverageDate(coverage.graceEndsAt)} />
        </SectionCard>

        <SectionCard title="Coverage IDs" icon="document-text-outline" iconColor="#8b5cf6" theme={theme}>
          <InfoRow label="Coverage ID" value={coverage.id} />
          <InfoRow label="Property ID" value={coverage.propertyId} />
        </SectionCard>

        <View className="gap-3 mt-2">
          {receipt?.receiptNumber ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/items/receipts/[receiptNumber]" as any,
                  params: {
                    receiptNumber: receipt.receiptNumber,
                    snapshot: encodeSnapshotParam(decodedSnapshot ?? {
                      checkoutSessionId: null,
                      property,
                      coverage,
                      billingReceipt: receipt,
                      settledAt: coverage.startsAt,
                    }),
                  },
                })
              }
              className="overflow-hidden rounded-2xl"
            >
              <LinearGradient
                colors={["#6366f1", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ height: 54, alignItems: "center", justifyContent: "center", flexDirection: "row" }}
              >
                <Ionicons name="receipt-outline" size={18} color="#fff" />
                <Text className="text-white font-semibold text-base ml-2">View Receipt</Text>
              </LinearGradient>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.push({ pathname: "/items/[id]", params: { id: property.id } })}
            className="h-14 rounded-2xl border border-border/50 items-center justify-center"
          >
            <Text className="text-sm font-semibold text-foreground">Open Property</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
