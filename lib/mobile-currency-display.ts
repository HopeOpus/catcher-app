import { useQuery } from "@tanstack/react-query";

export type CurrencyRateSnapshot = {
  source: "Frankfurter" | "Fallback";
  baseCurrency: "NGN";
  quoteCurrency: "USD";
  rateDate: string;
  fetchedAt: string;
  usdPerNgn: number;
  ngnPerUsd: number;
};

const FALLBACK_NGN_PER_USD = 1600;
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

export const FALLBACK_NGN_USD_RATE_SNAPSHOT: CurrencyRateSnapshot = {
  source: "Fallback",
  baseCurrency: "NGN",
  quoteCurrency: "USD",
  rateDate: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  usdPerNgn: 1 / FALLBACK_NGN_PER_USD,
  ngnPerUsd: FALLBACK_NGN_PER_USD,
};

type FrankfurterRateResponse = {
  date: string;
  base: string;
  quote: string;
  rate: number;
};

async function fetchNgnUsdRateSnapshot(): Promise<CurrencyRateSnapshot> {
  const response = await fetch("https://api.frankfurter.dev/v2/rate/NGN/USD", {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Frankfurter rate lookup failed with ${response.status}.`);
  }

  const payload = (await response.json()) as FrankfurterRateResponse;

  if (
    payload.base !== "NGN" ||
    payload.quote !== "USD" ||
    typeof payload.rate !== "number" ||
    Number.isNaN(payload.rate)
  ) {
    throw new Error("Frankfurter returned an unexpected NGN/USD payload.");
  }

  return {
    source: "Frankfurter",
    baseCurrency: "NGN",
    quoteCurrency: "USD",
    rateDate: payload.date,
    fetchedAt: new Date().toISOString(),
    usdPerNgn: payload.rate,
    ngnPerUsd: 1 / payload.rate,
  };
}

export function useNgnUsdRate() {
  return useQuery({
    queryKey: ["currency", "ngn-usd-display-rate"],
    queryFn: fetchNgnUsdRateSnapshot,
    staleTime: ONE_DAY_IN_MS,
    gcTime: ONE_DAY_IN_MS * 2,
    retry: 1,
  });
}

export function getResolvedNgnUsdRateSnapshot(
  snapshot?: CurrencyRateSnapshot | null,
): CurrencyRateSnapshot {
  return snapshot ?? FALLBACK_NGN_USD_RATE_SNAPSHOT;
}

export function convertNgnKoboToUsd(
  amountNgnKobo: number,
  snapshot?: CurrencyRateSnapshot | null,
): number {
  const resolvedSnapshot = getResolvedNgnUsdRateSnapshot(snapshot);
  return (amountNgnKobo / 100) * resolvedSnapshot.usdPerNgn;
}

export function formatUsdAmount(amountUsd: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amountUsd >= 100 ? 0 : 2,
    maximumFractionDigits: amountUsd >= 100 ? 0 : 2,
  }).format(amountUsd);
}

export function formatApproxUsdFromNgnKobo(
  amountNgnKobo: number,
  snapshot?: CurrencyRateSnapshot | null,
): string {
  return `~${formatUsdAmount(convertNgnKoboToUsd(amountNgnKobo, snapshot))}`;
}
