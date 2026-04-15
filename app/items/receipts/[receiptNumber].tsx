import StackHeader from "@/components/header.stack";
import {
  decodeSnapshotParam,
  encodeSnapshotParam,
  formatCoverageDate,
  formatNgnFromKobo,
} from "@/lib/checkout-artifacts";
import { useThemedColors } from "@/hooks/useThemedColors";
import { useGetBillingReceipt } from "@/services/api-hooks";
import type { CheckoutArtifactsSnapshot } from "@/types/mobile-api";
import { useQueryClient } from "@tanstack/react-query";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

export default function ReceiptDetailScreen() {
  const { receiptNumber, snapshot } = useLocalSearchParams<{ receiptNumber: string; snapshot?: string }>();
  const { theme, colors } = useThemedColors();
  const queryClient = useQueryClient();

  const decodedSnapshot = useMemo(
    () => decodeSnapshotParam<CheckoutArtifactsSnapshot>(snapshot),
    [snapshot],
  );
  const { data: receiptResponse } = useGetBillingReceipt(receiptNumber ?? "");

  useEffect(() => {
    if (decodedSnapshot?.billingReceipt?.receiptNumber) {
      queryClient.setQueryData(
        ["getBillingReceipt", decodedSnapshot.billingReceipt.receiptNumber],
        decodedSnapshot.billingReceipt,
      );
    }

    if (decodedSnapshot?.coverage?.id) {
      queryClient.setQueryData(["getCoverage", decodedSnapshot.coverage.id], decodedSnapshot.coverage);
    }
  }, [decodedSnapshot, queryClient]);

  const receipt =
    receiptResponse?.data ??
    (queryClient.getQueryData(["getBillingReceipt", receiptNumber]) as CheckoutArtifactsSnapshot["billingReceipt"]) ??
    decodedSnapshot?.billingReceipt ??
    null;
  const property = receipt?.property ?? decodedSnapshot?.property ?? null;
  const coverage = decodedSnapshot?.coverage ?? null;

  if (!receipt || !property) {
    return (
      <SafeAreaView className={`flex-1 ${theme} bg-background`}>
        <StackHeader title="Receipt" />
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="receipt-outline" size={42} color={colors.mutedForeground} />
          <Text className="text-lg font-semibold text-foreground mt-4">Receipt unavailable</Text>
          <Text className="text-sm text-muted-foreground text-center mt-2">
            We could not load this billing receipt snapshot yet.
          </Text>
          <Pressable onPress={() => router.back()} className="mt-6 px-5 py-3 rounded-xl border border-border/50">
            <Text className="text-sm font-medium text-foreground">Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 ${theme} bg-background`} edges={["bottom"]}>
      <StackHeader title="Billing Receipt" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        <View className="rounded-3xl overflow-hidden border border-border/30 mt-2 mb-5">
          <LinearGradient
            colors={theme === "dark" ? ["#111827", "#1f2937"] : ["#fff7ed", "#fef3c7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 20 }}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xs uppercase tracking-[2px] text-muted-foreground mb-2">
                  Receipt Issued
                </Text>
                <Text className="text-2xl font-bold text-foreground">{receipt.planName}</Text>
                <Text className="text-sm text-muted-foreground mt-1">
                  {property.name} • {receipt.receiptNumber}
                </Text>
              </View>
              <View className="px-3 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle" size={13} color="#10b981" />
                  <Text className="text-[11px] font-semibold ml-1.5 text-emerald-600">
                    {receipt.transactionStatus ?? "Confirmed"}
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row mt-5 gap-3">
              <View className="flex-1 rounded-2xl bg-black/5 dark:bg-white/5 p-4">
                <Text className="text-[11px] uppercase tracking-wide text-muted-foreground">Amount</Text>
                <Text className="text-lg font-semibold text-foreground mt-1">
                  {formatNgnFromKobo(receipt.amountKobo)}
                </Text>
              </View>
              <View className="flex-1 rounded-2xl bg-black/5 dark:bg-white/5 p-4">
                <Text className="text-[11px] uppercase tracking-wide text-muted-foreground">Reference</Text>
                <Text className="text-sm font-medium text-foreground mt-1" numberOfLines={1}>
                  {receipt.reference || "Not available"}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <SectionCard title="Receipt Details" icon="document-text-outline" iconColor="#f59e0b" theme={theme}>
          <InfoRow label="Receipt No." value={receipt.receiptNumber} />
          <InfoRow label="Plan" value={receipt.planName} />
          <InfoRow label="Currency" value={receipt.currency} />
          <InfoRow label="Issued" value={formatCoverageDate(receipt.issuedAt)} />
        </SectionCard>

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
          <InfoRow label="Starts" value={formatCoverageDate(receipt.startsAt)} />
          <InfoRow label="Expires" value={formatCoverageDate(receipt.expiresAt)} />
          <InfoRow label="Coverage ID" value={receipt.coverageId} />
        </SectionCard>

        <View className="gap-3 mt-2">
          {coverage?.id ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/items/coverage/[coverageId]" as any,
                  params: {
                    coverageId: coverage.id,
                    snapshot: encodeSnapshotParam(decodedSnapshot ?? {
                      checkoutSessionId: receipt.checkoutSessionId,
                      property,
                      coverage,
                      billingReceipt: receipt,
                      settledAt: receipt.issuedAt,
                    }),
                  },
                })
              }
              className="overflow-hidden rounded-2xl"
            >
              <LinearGradient
                colors={["#10b981", "#34d399"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ height: 54, alignItems: "center", justifyContent: "center", flexDirection: "row" }}
              >
                <Ionicons name="shield-outline" size={18} color="#fff" />
                <Text className="text-white font-semibold text-base ml-2">View Coverage</Text>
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
