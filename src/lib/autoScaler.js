/**
 * 24-Hour Auto-Scaling & SLA Breach Simulator
 * --------------------------------------------
 * Implements the EXACT official ABES Cloud system parameters:
 *   - Target utilization: 70% per instance (0.70)
 *   - Minimum instances: 1 at every hour
 *   - Scale-up delay: 1 hour (new instances serve traffic only from the next hour)
 *   - Instances required = ceil(requests/sec / (instanceCapacity * 0.70))
 *   - PaaS scales one instance at a time (scaleStep = 1)
 *
 * SLA Breach Detection:
 *   - SLA Breach (CRITICAL): traffic > servingInstances * instanceCapacity
 *     (demand exceeded 100% hard capacity during the 1-hour scale-up delay)
 *   - Target Warning: traffic > servingInstances * instanceCapacity * 0.70
 *     (utilization exceeded 70% target threshold while scaling catches up)
 */

import { RATE_CARD, getIaasTier } from "@/config/rateCard";

function runHourlySimulation({
  label,
  traffic24h,
  capacityRps,
  hourlyRate,
  scaleStep = null, // null = scale directly to required (IaaS); 1 = one instance at a time (PaaS)
  card = RATE_CARD,
}) {
  const targetUtil = card.autoScaling.targetUtilization; // 0.70
  const minInstances = card.autoScaling.minInstances; // 1
  const scaleUpDelayHours = card.autoScaling.scaleUpDelayHours; // 1
  const daysPerMonth = card.meta.daysPerMonth; // 30

  let servingInstances = minInstances;
  const hourly = [];
  const events = [];
  const slaBreaches = [];

  for (let hour = 0; hour < 24; hour++) {
    const traffic = Number(traffic24h[hour] ?? 0);

    // Exact official formula: ceil(rps / (capacity × 0.70)), min 1
    const requiredInstances = Math.max(
      minInstances,
      Math.ceil(traffic / (capacityRps * targetUtil))
    );

    const hardCapacityRps = servingInstances * capacityRps;
    const targetCapacityRps = Number((hardCapacityRps * targetUtil).toFixed(2));
    const utilizationPct =
      hardCapacityRps > 0
        ? Number(((traffic / hardCapacityRps) * 100).toFixed(1))
        : 0;

    // SLA breach: incoming load exceeds 100% of currently serving capacity
    const slaBreach = traffic > hardCapacityRps;
    const targetExceeded = traffic > targetCapacityRps;
    const unservedRps = slaBreach
      ? Number((traffic - hardCapacityRps).toFixed(2))
      : 0;

    let nextServing = servingInstances;
    let pendingDelta = 0;
    let action = "hold";

    if (requiredInstances > servingInstances) {
      // Scale-up is queued NOW; new instances serve only from the NEXT hour
      const desiredNext =
        scaleStep !== null
          ? Math.min(requiredInstances, servingInstances + scaleStep)
          : requiredInstances;
      pendingDelta = desiredNext - servingInstances;
      nextServing = desiredNext;
      action = "scale_up_queued";

      events.push({
        hour,
        label: `${String(hour).padStart(2, "0")}:00`,
        activeFrom:
          hour < 23
            ? `${String(hour + 1).padStart(2, "0")}:00`
            : "Next Day 00:00",
        type: "scale_out",
        from: servingInstances,
        to: desiredNext,
        required: requiredInstances,
        traffic,
        reason:
          scaleStep !== null
            ? `Queued +${pendingDelta} instance (PaaS scales 1 at a time); needed ${requiredInstances} for ${traffic} req/s at 70% target`
            : `Queued +${pendingDelta} instance(s) due to ${traffic} req/s requiring ${requiredInstances} instance(s); live after ${scaleUpDelayHours}h delay`,
      });
    } else if (requiredInstances < servingInstances) {
      const desiredNext =
        scaleStep !== null
          ? Math.max(requiredInstances, servingInstances - scaleStep)
          : requiredInstances;
      const drop = servingInstances - desiredNext;
      nextServing = desiredNext;
      action = "scale_down";

      events.push({
        hour,
        label: `${String(hour).padStart(2, "0")}:00`,
        activeFrom:
          hour < 23
            ? `${String(hour + 1).padStart(2, "0")}:00`
            : "Next Day 00:00",
        type: "scale_in",
        from: servingInstances,
        to: desiredNext,
        required: requiredInstances,
        traffic,
        reason: `Queued -${drop} instance(s); load ${traffic} req/s only needs ${requiredInstances} instance(s)`,
      });
    }

    if (slaBreach) {
      slaBreaches.push({
        hour,
        label: `${String(hour).padStart(2, "0")}:00`,
        traffic,
        servingInstances,
        requiredInstances,
        hardCapacityRps,
        unservedRps,
        utilizationPct,
        cause:
          pendingDelta > 0
            ? `1-hour scale-up delay: needed ${requiredInstances} instance(s), only ${servingInstances} serving`
            : `Capacity shortfall: ${traffic} req/s exceeded ${hardCapacityRps} req/s`,
      });
    }

    hourly.push({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      traffic: Number(traffic.toFixed(2)),
      // Current serving count used for billing & SLA check
      instances: servingInstances,
      servingInstances,
      requiredInstances,
      pendingInstances: nextServing,
      pendingDelta,
      capacity: hardCapacityRps,
      targetCapacity: targetCapacityRps,
      utilization: utilizationPct,
      utilizationPct,
      targetExceeded,
      slaBreach,
      unservedRps,
      hourlyCost: Number((servingInstances * hourlyRate).toFixed(2)),
      action,
    });

    // Advance to next hour (new instances serve traffic starting NEXT hour!)
    servingInstances = nextServing;
  }

  const instanceCounts = hourly.map((h) => h.servingInstances);
  const peakRequired = Math.max(...hourly.map((h) => h.requiredInstances));
  const totalInstanceHours24h = instanceCounts.reduce((s, n) => s + n, 0);
  const monthlyInstanceHours = totalInstanceHours24h * daysPerMonth; // 24h × 30d = 720h baseline
  const avgInstances = totalInstanceHours24h / 24;
  const avgUtilization =
    hourly.reduce((s, h) => s + h.utilizationPct, 0) / 24;

  return {
    configured: true,
    label,
    parameters: {
      capacityRps,
      hourlyRate,
      scaleStep,
      targetUtilization: Number((targetUtil * 100).toFixed(0)),
      minInstances,
      scaleUpDelayHours,
      trafficUnit: card.meta.trafficUnit,
    },
    hourly,
    events,
    slaBreaches,
    summary: {
      minInstances: Math.min(...instanceCounts),
      maxInstances: Math.max(...instanceCounts),
      peakRequiredInstances: peakRequired,
      avgInstances: Number(avgInstances.toFixed(2)),
      avgUtilization: Number(avgUtilization.toFixed(1)),
      totalInstanceHours24h,
      monthlyInstanceHours,
      scaleOutCount: events.filter((e) => e.type === "scale_out").length,
      scaleInCount: events.filter((e) => e.type === "scale_in").length,
      slaBreachCount: slaBreaches.length,
      targetExceededHours: hourly.filter((h) => h.targetExceeded).length,
      totalUnservedRps: Number(
        slaBreaches.reduce((s, b) => s + b.unservedRps, 0).toFixed(2)
      ),
    },
  };
}

/**
 * Runs 24-hour auto-scaling simulations for the selected IaaS tier AND PaaS,
 * plus lightweight stats for all 3 IaaS tiers so the cost calculator can compare them.
 */
export function simulateAutoScaling(
  traffic24h,
  iaasTierKey = "small",
  card = RATE_CARD
) {
  const tier = getIaasTier(iaasTierKey, card);
  const paas = card.pricing.paas;

  const iaasSim = runHourlySimulation({
    label: tier.label,
    traffic24h,
    capacityRps: tier.capacityRps,
    hourlyRate: tier.hourlyRate,
    scaleStep: null,
    card,
  });

  const paasSim = runHourlySimulation({
    label: "PaaS",
    traffic24h,
    capacityRps: paas.capacityRps,
    hourlyRate: paas.hourlyRate,
    scaleStep: paas.scaleStep, // Scales 1 instance at a time!
    card,
  });

  // Compute all 3 IaaS tiers for comparison transparency
  const byIaasTier = {};
  for (const key of ["small", "medium", "large"]) {
    const t = card.pricing.iaasTiers[key];
    byIaasTier[key] =
      key === tier.id
        ? iaasSim
        : runHourlySimulation({
            label: t.label,
            traffic24h,
            capacityRps: t.capacityRps,
            hourlyRate: t.hourlyRate,
            scaleStep: null,
            card,
          });
  }

  // Expose selected IaaS sim at top level for backwards-compatible chart binding,
  // plus both `iaas`, `paas`, and `byIaasTier` for interactive switching!
  return {
    ...iaasSim,
    selectedIaasTier: tier.id,
    iaas: iaasSim,
    paas: paasSim,
    byIaasTier,
  };
}
