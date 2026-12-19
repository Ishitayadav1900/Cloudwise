/**
 * Recommendation Engine (Transparent Rule-Based Advisor)
 * ------------------------------------------------------
 * Every single rule implemented here is documented verbatim on the
 * /how-we-decide page so college viva judges can audit every decision.
 */

import { RATE_CARD } from "@/config/rateCard";

export function analyzeTrafficShape(traffic24h) {
  const total = traffic24h.reduce((sum, v) => sum + v, 0);
  const peak = Math.max(...traffic24h);
  const min = Math.min(...traffic24h);
  const avg = total / 24;
  const peakToAvgRatio = avg > 0 ? peak / avg : 1;

  return {
    totalTraffic24h: Number(total.toFixed(2)),
    peakTraffic: Number(peak.toFixed(2)),
    minTraffic: Number(min.toFixed(2)),
    avgTraffic: Number(avg.toFixed(2)),
    peakToAvgRatio: Number(peakToAvgRatio.toFixed(2)),
  };
}

export function recommendCloudModels(inputs, scaling = null, costs = null, card = RATE_CARD) {
  const {
    users,
    traffic24h,
    storageGb,
    dataOutGb,
    osLevelControl,
    campusDataRequired,
  } = inputs;

  const trafficStats = analyzeTrafficShape(traffic24h);
  const scores = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const reasons = [];
  const deploymentReasons = [];
  const ruleTriggers = [];

  // Rule 1: OS-Level Control Requirement (HARD RULE)
  if (osLevelControl) {
    scores.IaaS += 5;
    ruleTriggers.push({
      id: "R1",
      rule: "OS-Level Control Required",
      impact: "Forces IaaS (+5 pts)",
    });
    reasons.push(
      "Rule R1: OS-level control is required — only IaaS provides root/admin access to the operating system, kernel, and custom packages."
    );
  } else {
    scores.PaaS += 3;
    scores.SaaS += 2;
    ruleTriggers.push({
      id: "R1",
      rule: "No OS-Level Control",
      impact: "PaaS +3, SaaS +2",
    });
    reasons.push(
      "Rule R1: No OS-level control is required — managed PaaS and SaaS remove OS patching and server administration."
    );
  }

  // Rule 2: Campus Data Residency Constraint
  if (campusDataRequired) {
    scores.IaaS += 2;
    ruleTriggers.push({
      id: "R2",
      rule: "Campus Data Residency Required",
      impact: "IaaS +2; restricts multi-tenant Public SaaS",
    });
    reasons.push(
      "Rule R2: Campus data residency restricts public multi-tenant SaaS; dedicated/private or hybrid setups are prioritized."
    );
  } else {
    scores.SaaS += 2;
    scores.PaaS += 1;
    ruleTriggers.push({
      id: "R2",
      rule: "No Campus Data Constraint",
      impact: "SaaS +2, PaaS +1",
    });
    reasons.push(
      "Rule R2: No campus data restriction applies — public cloud IaaS, PaaS, and SaaS are all eligible."
    );
  }

  // Rule 3: Traffic Burstiness (Peak-to-Average Ratio)
  if (trafficStats.peakToAvgRatio >= 1.75) {
    scores.PaaS += 2;
    ruleTriggers.push({
      id: "R3",
      rule: "Bursty Traffic (>= 1.75x peak/avg)",
      impact: "PaaS +2",
    });
    reasons.push(
      `Rule R3: Traffic is bursty (${trafficStats.peakToAvgRatio}x peak-to-average). Elastic pay-per-hour models handle spikes more efficiently than fixed capacity.`
    );
  } else {
    scores.IaaS += 2;
    ruleTriggers.push({
      id: "R3",
      rule: "Steady Traffic (< 1.75x peak/avg)",
      impact: "IaaS +2 (Reserved IaaS friendly)",
    });
    reasons.push(
      `Rule R3: Traffic is steady (${trafficStats.peakToAvgRatio}x peak-to-average). Predictable demand pairs well with Reserved IaaS (40% discount over 720h).`
    );
  }

  // Rule 4: SLA Breach Awareness (1-hour scale-up delay penalty)
  const iaasBreaches = scaling?.iaas?.summary?.slaBreachCount ?? 0;
  const paasBreaches = scaling?.paas?.summary?.slaBreachCount ?? 0;
  if (iaasBreaches > 0 || paasBreaches > 0) {
    if (paasBreaches > iaasBreaches) {
      scores.IaaS += 1;
      ruleTriggers.push({
        id: "R4",
        rule: "PaaS Scale Step Bottleneck",
        impact: `IaaS +1 (PaaS had ${paasBreaches} SLA breach hr vs IaaS ${iaasBreaches})`,
      });
      reasons.push(
        `Rule R4: Because PaaS scales only 1 instance per hour, it experienced ${paasBreaches} SLA breach hour(s) versus ${iaasBreaches} for IaaS.`
      );
    } else if (iaasBreaches > 0 && !campusDataRequired) {
      scores.SaaS += 1;
      ruleTriggers.push({
        id: "R4",
        rule: "Unlimited-Capacity Spike Protection",
        impact: `SaaS +1 (auto-scaling suffered ${iaasBreaches} breach hr)`,
      });
      reasons.push(
        `Rule R4: Sudden spikes caused ${iaasBreaches} SLA breach hour(s) under the 1-hour scale-up delay. SaaS avoids scaling delays with unlimited capacity.`
      );
    }
  }

  // Rule 5: Official Cost Leader Bonus (+2 points to lowest eligible cloud model)
  if (costs?.configured && costs?.models) {
    const costByService = {
      IaaS: Math.min(
        costs.models.onDemandIaas.total,
        costs.models.reservedIaas.total
      ),
      PaaS: costs.models.paas.total,
      SaaS: costs.models.saas.total,
    };
    const cheapestService = Object.entries(costByService).sort(
      (a, b) => a[1] - b[1]
    )[0];
    scores[cheapestService[0]] += 2;
    ruleTriggers.push({
      id: "R5",
      rule: "Lowest-Cost Cloud Model Bonus",
      impact: `${cheapestService[0]} +2 (₹${cheapestService[1].toLocaleString("en-IN")}/mo)`,
    });
    reasons.push(
      `Rule R5: ${cheapestService[0]} offers the lowest estimated cloud cost at ${card.meta.currencySymbol}${cheapestService[1].toLocaleString("en-IN")}/month (including ₹${storageGb * card.pricing.storagePerGbMonth} storage & ₹${dataOutGb * card.pricing.dataOutPerGb} egress).`
    );
  }

  // Determine winning Service Model (Rule R1 hard override for OS control)
  let serviceModel;
  if (osLevelControl) {
    serviceModel = "IaaS";
  } else {
    serviceModel = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
  }

  // Rule D1–D3: Deployment Model
  let deploymentModel = "Public Cloud";
  if (campusDataRequired && osLevelControl) {
    deploymentModel = "Private Cloud";
    deploymentReasons.push(
      "Rule D1: Both campus data residency and OS-level control are required → Private Cloud keeps data and full OS control isolated on dedicated infrastructure."
    );
  } else if (campusDataRequired) {
    deploymentModel = "Hybrid Cloud";
    deploymentReasons.push(
      "Rule D2: Campus data must stay on campus while compute stays managed/elastic → Hybrid Cloud protects sensitive records and bursts traffic safely."
    );
  } else {
    deploymentModel = "Public Cloud";
    deploymentReasons.push(
      "Rule D3: No campus data restriction applies → Public Cloud provides maximum elasticity with zero hardware CapEx."
    );
  }

  // On-Premise advisory note
  if (
    costs?.configured &&
    costs.cheapestModel === "onPremise" &&
    campusDataRequired
  ) {
    deploymentReasons.push(
      `Note: On-Premise is also the lowest total cost (${card.meta.currencySymbol}${costs.cheapestMonthlyCost.toLocaleString("en-IN")}/mo) and satisfies campus residency natively.`
    );
  }

  return {
    serviceModel,
    deploymentModel,
    scores,
    reasons,
    deploymentReasons,
    ruleTriggers,
    trafficStats,
    userCount: users,
  };
}
