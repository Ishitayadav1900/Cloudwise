import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import {
  isLocalDevStoreEnabled,
  localDeleteScenario,
  localFindScenario,
  localUpdateScenario,
} from "@/lib/localScenarioStore";
import { runEstimate } from "@/lib/estimator";
import { validateScenarioMetadata } from "@/lib/validation";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function serialize(row) {
  return {
    ...row,
    cheapest_monthly_cost: Number(row.cheapest_monthly_cost),
    shareUrl: `/share/${row.share_code}`,
  };
}

async function findInNeon(sql, identifier) {
  if (UUID_REGEX.test(identifier)) {
    const rows = await sql`SELECT * FROM scenarios WHERE id = ${identifier} LIMIT 1`;
    return rows[0] || null;
  }
  const rows = await sql`SELECT * FROM scenarios WHERE share_code = ${identifier} LIMIT 1`;
  return rows[0] || null;
}

export async function GET(_request, context) {
  const { id } = await context.params;

  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const row = await findInNeon(sql, id);
      if (!row) {
        return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
      }
      return NextResponse.json({ scenario: serialize(row), storageMode: "neon" });
    } catch (err) {
      return NextResponse.json(
        { error: "Failed to load scenario.", details: err?.message },
        { status: 500 }
      );
    }
  }

  if (isLocalDevStoreEnabled()) {
    const row = localFindScenario(id);
    if (!row) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario: serialize(row), storageMode: "local-dev" });
  }

  return NextResponse.json(
    { error: "DATABASE_URL is not configured." },
    { status: 503 }
  );
}

export async function PATCH(request, context) {
  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const existing = await findInNeon(sql, id);
      if (!existing) {
        return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
      }
      const metaCheck = validateScenarioMetadata({
        name: body.name ?? existing.name,
        description: body.description ?? existing.description,
      });
      if (!metaCheck.valid) {
        return NextResponse.json(
          { error: "Validation failed.", details: metaCheck.errors },
          { status: 400 }
        );
      }

      let updatedRow;
      if (body.inputs) {
        const outcome = runEstimate(body.inputs);
        if (!outcome.ok) {
          return NextResponse.json(
            { error: "Workload validation failed.", details: outcome.errors },
            { status: 400 }
          );
        }
        const r = outcome.result;
        [updatedRow] = await sql`
          UPDATE scenarios
          SET
            name = ${metaCheck.data.name},
            description = ${metaCheck.data.description},
            inputs = ${JSON.stringify(r.inputs)}::jsonb,
            estimate_result = ${JSON.stringify(r)}::jsonb,
            recommended_service = ${r.recommendation.serviceModel},
            recommended_deployment = ${r.recommendation.deploymentModel},
            cheapest_model = ${r.costs.cheapestModel},
            cheapest_monthly_cost = ${r.costs.cheapestMonthlyCost},
            updated_at = NOW()
          WHERE id = ${existing.id}
          RETURNING *
        `;
      } else {
        [updatedRow] = await sql`
          UPDATE scenarios
          SET name = ${metaCheck.data.name}, description = ${metaCheck.data.description}, updated_at = NOW()
          WHERE id = ${existing.id}
          RETURNING *
        `;
      }

      return NextResponse.json({ scenario: serialize(updatedRow), storageMode: "neon" });
    } catch (err) {
      return NextResponse.json(
        { error: "Failed to update scenario.", details: err?.message },
        { status: 500 }
      );
    }
  }

  if (isLocalDevStoreEnabled()) {
    const existing = localFindScenario(id);
    if (!existing) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    const metaCheck = validateScenarioMetadata({
      name: body.name ?? existing.name,
      description: body.description ?? existing.description,
    });
    if (!metaCheck.valid) {
      return NextResponse.json(
        { error: "Validation failed.", details: metaCheck.errors },
        { status: 400 }
      );
    }

    const updates = {
      name: metaCheck.data.name,
      description: metaCheck.data.description,
    };
    if (body.inputs) {
      const outcome = runEstimate(body.inputs);
      if (!outcome.ok) {
        return NextResponse.json(
          { error: "Workload validation failed.", details: outcome.errors },
          { status: 400 }
        );
      }
      const r = outcome.result;
      updates.inputs = r.inputs;
      updates.estimate_result = r;
      updates.recommended_service = r.recommendation.serviceModel;
      updates.recommended_deployment = r.recommendation.deploymentModel;
      updates.cheapest_model = r.costs.cheapestModel;
      updates.cheapest_monthly_cost = r.costs.cheapestMonthlyCost;
    }

    const updated = localUpdateScenario(existing.id, updates);
    return NextResponse.json({ scenario: serialize(updated), storageMode: "local-dev" });
  }

  return NextResponse.json(
    { error: "DATABASE_URL is not configured." },
    { status: 503 }
  );
}

export async function DELETE(_request, context) {
  const { id } = await context.params;

  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const existing = await findInNeon(sql, id);
      if (!existing) {
        return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
      }
      await sql`DELETE FROM scenarios WHERE id = ${existing.id}`;
      return NextResponse.json({ deleted: true, id: existing.id, storageMode: "neon" });
    } catch (err) {
      return NextResponse.json(
        { error: "Failed to delete scenario.", details: err?.message },
        { status: 500 }
      );
    }
  }

  if (isLocalDevStoreEnabled()) {
    const ok = localDeleteScenario(id);
    if (!ok) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id, storageMode: "local-dev" });
  }

  return NextResponse.json(
    { error: "DATABASE_URL is not configured." },
    { status: 503 }
  );
}
