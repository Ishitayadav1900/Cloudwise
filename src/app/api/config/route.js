import { NextResponse } from "next/server";
import {
  RATE_CARD,
  getMissingRateCardFields,
  isRateCardConfigured,
} from "@/config/rateCard";
import { isDatabaseConfigured } from "@/lib/db";
import { isLocalDevStoreEnabled } from "@/lib/localScenarioStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbReady = isDatabaseConfigured();
  const localDev = !dbReady && isLocalDevStoreEnabled();

  return NextResponse.json({
    rateCard: {
      name: RATE_CARD.meta.name,
      version: RATE_CARD.meta.version,
      currency: RATE_CARD.meta.currency,
      currencySymbol: RATE_CARD.meta.currencySymbol,
      daysPerMonth: RATE_CARD.meta.daysPerMonth,
      hoursPerMonth: RATE_CARD.meta.hoursPerMonth,
      trafficUnit: RATE_CARD.meta.trafficUnit,
      configured: isRateCardConfigured(RATE_CARD),
      missingFields: getMissingRateCardFields(RATE_CARD),
    },
    databaseConfigured: dbReady,
    storageAvailable: dbReady || localDev,
    storageMode: dbReady ? "neon" : localDev ? "local-dev" : "unconfigured",
  });
}
