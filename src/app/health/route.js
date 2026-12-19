import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { isLocalDevStoreEnabled } from "@/lib/localScenarioStore";
import {
  RATE_CARD,
  getMissingRateCardFields,
  isRateCardConfigured,
} from "@/config/rateCard";

export const dynamic = "force-dynamic";

/**
 * GET /health
 * Returns API health, storage mode (neon / local-dev / unconfigured),
 * and official ABES Cloud rate card status.
 */
export async function GET() {
  let database = "unconfigured";
  let storageMode = "unconfigured";
  let dbError = null;

  if (isDatabaseConfigured()) {
    storageMode = "neon";
    try {
      const sql = getSql();
      await sql`SELECT 1 AS ok`;
      database = "connected";
    } catch (err) {
      database = "error";
      dbError = err?.message || "Unable to reach Neon PostgreSQL.";
    }
  } else if (isLocalDevStoreEnabled()) {
    storageMode = "local-dev";
    database = "local-dev-fallback";
  }

  const rateCardLoaded = isRateCardConfigured(RATE_CARD);
  const missingRateCardFields = getMissingRateCardFields(RATE_CARD);
  const healthy = database !== "error";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "cloudwise",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      database,
      storageMode,
      ...(dbError ? { databaseError: dbError } : {}),
      rateCard: {
        name: RATE_CARD.meta.name,
        version: RATE_CARD.meta.version,
        currency: RATE_CARD.meta.currency,
        hoursPerMonth: RATE_CARD.meta.hoursPerMonth,
        configured: rateCardLoaded,
        missingFieldCount: missingRateCardFields.length,
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
