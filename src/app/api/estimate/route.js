import { NextResponse } from "next/server";
import { runEstimate } from "@/lib/estimator";

export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Validates workload inputs and returns:
 *   - Cloud service & deployment recommendation with reasoning
 *   - 24-hour auto-scaling simulation (when rateCard autoScaling params are set)
 *   - Monthly cost comparison across all 5 models (when rateCard pricing is set)
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const outcome = runEstimate(body);
  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        details: outcome.errors,
      },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome.result, { status: 200 });
}
