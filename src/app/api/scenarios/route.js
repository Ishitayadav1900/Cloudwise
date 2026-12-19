import { NextResponse } from "next/server";
import { generateShareCode, getSql, isDatabaseConfigured } from "@/lib/db";
import {
  isLocalDevStoreEnabled,
  localCreateScenario,
  localListScenarios,
} from "@/lib/localScenarioStore";
import { runEstimate } from "@/lib/estimator";
import { validateScenarioMetadata } from "@/lib/validation";

export const dynamic = "force-dynamic";

function computeDashboardStats(rows) {
  const byServiceModel = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const byDeploymentModel = {
    "Public Cloud": 0,
    "Private Cloud": 0,
    "Hybrid Cloud": 0,
  };

  let totalCost = 0;
  let totalUsers = 0;
  let totalStorageGb = 0;
  let totalDataOutGb = 0;
  let totalSlaBreaches = 0;

  for (const row of rows) {
    if (byServiceModel[row.recommended_service] !== undefined) {
      byServiceModel[row.recommended_service] += 1;
    }
    if (byDeploymentModel[row.recommended_deployment] !== undefined) {
      byDeploymentModel[row.recommended_deployment] += 1;
    }
    totalCost += Number(row.cheapest_monthly_cost || 0);
    totalUsers += Number(row.inputs?.users || 0);
    totalStorageGb += Number(row.inputs?.storageGb || 0);
    totalDataOutGb += Number(row.inputs?.dataOutGb || 0);
    totalSlaBreaches += Number(
      row.estimate_result?.scaling?.iaas?.summary?.slaBreachCount ??
        row.estimate_result?.scaling?.summary?.slaBreachCount ??
        0
    );
  }

  return {
    totalScenarios: rows.length,
    avgMonthlyCost:
      rows.length > 0 ? Number((totalCost / rows.length).toFixed(2)) : 0,
    totalUsers,
    totalStorageGb: Number(totalStorageGb.toFixed(1)),
    totalDataOutGb: Number(totalDataOutGb.toFixed(1)),
    totalSlaBreaches,
    byServiceModel,
    byDeploymentModel,
  };
}

function serialize(row) {
  return {
    ...row,
    cheapest_monthly_cost: Number(row.cheapest_monthly_cost),
    shareUrl: `/share/${row.share_code}`,
  };
}

export async function GET() {
  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const rows = await sql`
        SELECT
          id, share_code, name, description, inputs, estimate_result,
          recommended_service, recommended_deployment, cheapest_model,
          cheapest_monthly_cost, created_at, updated_at
        FROM scenarios
        ORDER BY created_at DESC
      `;
      const scenarios = rows.map(serialize);
      return NextResponse.json({
        databaseConfigured: true,
        storageMode: "neon",
        scenarios,
        stats: computeDashboardStats(scenarios),
      });
    } catch (err) {
      return NextResponse.json(
        {
          error: "Failed to fetch saved scenarios from Neon PostgreSQL.",
          details: err?.message,
        },
        { status: 500 }
      );
    }
  }

  // Clearly separated local dev configuration until Neon DATABASE_URL is connected
  if (isLocalDevStoreEnabled()) {
    const scenarios = localListScenarios().map(serialize);
    return NextResponse.json({
      databaseConfigured: false,
      storageMode: "local-dev",
      scenarios,
      stats: computeDashboardStats(scenarios),
      message:
        "Using local development store (.local-dev/scenarios.json). Connect Neon DATABASE_URL in .env.local for stateless PostgreSQL storage.",
    });
  }

  return NextResponse.json({
    databaseConfigured: false,
    storageMode: "unconfigured",
    scenarios: [],
    stats: computeDashboardStats([]),
    message:
      "Neon PostgreSQL is not configured. Set DATABASE_URL in your Vercel environment variables and run db/schema.sql.",
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const metaCheck = validateScenarioMetadata(body);
  if (!metaCheck.valid) {
    return NextResponse.json(
      { error: "Validation failed.", details: metaCheck.errors },
      { status: 400 }
    );
  }

  const estimateOutcome = runEstimate(body.inputs);
  if (!estimateOutcome.ok) {
    return NextResponse.json(
      { error: "Workload validation failed.", details: estimateOutcome.errors },
      { status: 400 }
    );
  }

  const result = estimateOutcome.result;
  const shareCode = generateShareCode(8);

  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const [created] = await sql`
        INSERT INTO scenarios (
          share_code, name, description, inputs, estimate_result,
          recommended_service, recommended_deployment, cheapest_model,
          cheapest_monthly_cost
        )
        VALUES (
          ${shareCode},
          ${metaCheck.data.name},
          ${metaCheck.data.description},
          ${JSON.stringify(result.inputs)}::jsonb,
          ${JSON.stringify(result)}::jsonb,
          ${result.recommendation.serviceModel},
          ${result.recommendation.deploymentModel},
          ${result.costs.cheapestModel},
          ${result.costs.cheapestMonthlyCost}
        )
        RETURNING *
      `;
      return NextResponse.json(
        { scenario: serialize(created), storageMode: "neon" },
        { status: 201 }
      );
    } catch (err) {
      return NextResponse.json(
        { error: "Failed to save scenario to Neon.", details: err?.message },
        { status: 500 }
      );
    }
  }

  if (isLocalDevStoreEnabled()) {
    const created = localCreateScenario({
      share_code: shareCode,
      name: metaCheck.data.name,
      description: metaCheck.data.description,
      inputs: result.inputs,
      estimate_result: result,
      recommended_service: result.recommendation.serviceModel,
      recommended_deployment: result.recommendation.deploymentModel,
      cheapest_model: result.costs.cheapestModel,
      cheapest_monthly_cost: result.costs.cheapestMonthlyCost,
    });
    return NextResponse.json(
      { scenario: serialize(created), storageMode: "local-dev" },
      { status: 201 }
    );
  }

  return NextResponse.json(
    {
      error:
        "DATABASE_URL is not configured. Connect Neon PostgreSQL to persist scenarios in production.",
    },
    { status: 503 }
  );
}
