/**
 * Monthly Cost Calculator (EXACT Official ABES Cloud Rate Card)
 * -----------------------------------------------------------
 * Calculates itemized monthly costs across all 5 official models for a
 * 30-day month (720 hours):
 *   1. On-Demand IaaS (selected tier: Small ₹4/hr, Medium ₹8/hr, Large ₹16/hr)
 *   2. Reserved IaaS  (40% discount, charged for all 720 hours/month)
 *   3. PaaS           (₹6/hr per instance, 150 req/s, scales 1 at a time)
 *   4. SaaS           (₹150/user/month, unlimited capacity)
 *   5. On-Premise     (₹2,40,000 / 36 mo + ₹3,000/mo power & maintenance, 400 req/s)
 *
 * Global rates applied consistently across all 5 options:
 *   - Storage: ₹2 / GB / month
 *   - Data transfer out: ₹5 / GB
 */

import { IAAS_TIER_ORDER, RATE_CARD, getIaasTier } from "@/config/rateCard";

function round2(val) {
  return Number(Number(val).toFixed(2));
}

export function calculateMonthlyCosts(inputs, scaling, card = RATE_CARD) {
  const { users, storageGb, dataOutGb, traffic24h } = inputs;
  const p = card.pricing;
  const hoursPerMonth = card.meta.hoursPerMonth; // 720
  const targetUtil = card.autoScaling.targetUtilization; // 0.70

  // Shared metered costs (exact official rates)
  const storageCost = round2(storageGb * p.storagePerGbMonth);
  const dataOutCost = round2(dataOutGb * p.dataOutPerGb);

  // Selected IaaS tier
  const tier = getIaasTier(inputs.iaasTier, card);
  const iaasSim = scaling.byIaasTier?.[tier.id] || scaling.iaas || scaling;
  const paasSim = scaling.paas;

  // 1. On-Demand IaaS (auto-scaled serving instances × 30 days)
  const odInstanceHours = iaasSim.summary.monthlyInstanceHours;
  const odCompute = round2(odInstanceHours * tier.hourlyRate);
  const onDemandIaasTotal = round2(odCompute + storageCost + dataOutCost);

  // 2. Reserved IaaS (40% discount, charged for ALL 720 hours/month, covers peak required instances)
  const reservedDiscount = p.reservedIaas.discountPercent; // 40
  const reservedHourlyRate = round2(
    tier.hourlyRate * (1 - reservedDiscount / 100)
  );
  const reservedInstances = iaasSim.summary.peakRequiredInstances;
  const reservedInstanceHours = reservedInstances * p.reservedIaas.billingHoursPerMonth; // × 720
  const reservedCompute = round2(reservedInstanceHours * reservedHourlyRate);
  const reservedIaasTotal = round2(reservedCompute + storageCost + dataOutCost);

  // 3. PaaS (₹6/hr per instance, 150 req/s, scales 1 at a time)
  const paasInstanceHours = paasSim.summary.monthlyInstanceHours;
  const paasCompute = round2(paasInstanceHours * p.paas.hourlyRate);
  const paasTotal = round2(paasCompute + storageCost + dataOutCost);

  // 4. SaaS (₹150/user/month, unlimited capacity)
  const saasSubscription = round2(users * p.saas.perUserMonth);
  const saasTotal = round2(saasSubscription + storageCost + dataOutCost);

  // 5. On-Premise (₹2,40,000 amortized over 36 mo + ₹3,000/mo power & maintenance, 400 req/s per server)
  const peakTraffic = Math.max(...traffic24h);
  const serversNeeded = Math.max(
    1,
    Math.ceil(peakTraffic / (p.onPremise.capacityRps * targetUtil))
  );
  const amortizedHardware = round2(
    serversNeeded * (p.onPremise.oneTimeCost / p.onPremise.amortizationMonths)
  );
  const powerAndMaintenance = round2(
    serversNeeded * p.onPremise.powerAndMaintenanceMonth
  );
  const onPremiseTotal = round2(
    amortizedHardware + powerAndMaintenance + storageCost + dataOutCost
  );

  // Also compare all 3 IaaS tiers (On-Demand + Reserved) so users can see the cheapest tier
  const iaasTierComparison = IAAS_TIER_ORDER.map((tierKey) => {
    const t = p.iaasTiers[tierKey];
    const sim = scaling.byIaasTier[tierKey];
    const odComp = round2(sim.summary.monthlyInstanceHours * t.hourlyRate);
    const odTot = round2(odComp + storageCost + dataOutCost);
    const resRate = round2(t.hourlyRate * (1 - reservedDiscount / 100));
    const resInst = sim.summary.peakRequiredInstances;
    const resComp = round2(
      resInst * p.reservedIaas.billingHoursPerMonth * resRate
    );
    const resTot = round2(resComp + storageCost + dataOutCost);

    return {
      tier: tierKey,
      label: t.label,
      hourlyRate: t.hourlyRate,
      reservedHourlyRate: resRate,
      capacityRps: t.capacityRps,
      monthlyInstanceHours: sim.summary.monthlyInstanceHours,
      peakRequiredInstances: resInst,
      slaBreachCount: sim.summary.slaBreachCount,
      onDemandTotal: odTot,
      reservedTotal: resTot,
    };
  });

  const models = {
    onDemandIaas: {
      label: `On-Demand ${tier.label}`,
      shortLabel: "On-Demand IaaS",
      tier: tier.id,
      hourlyRate: tier.hourlyRate,
      capacityRps: tier.capacityRps,
      monthlyInstanceHours: odInstanceHours,
      slaBreachCount: iaasSim.summary.slaBreachCount,
      total: onDemandIaasTotal,
      formula: `${odInstanceHours} inst-hrs × ₹${tier.hourlyRate}/hr + storage + egress`,
      breakdown: {
        compute: odCompute,
        storage: storageCost,
        dataOut: dataOutCost,
      },
    },
    reservedIaas: {
      label: `Reserved ${tier.label}`,
      shortLabel: "Reserved IaaS",
      tier: tier.id,
      hourlyRate: reservedHourlyRate,
      discountPercent: reservedDiscount,
      capacityRps: tier.capacityRps,
      reservedInstances,
      monthlyInstanceHours: reservedInstanceHours,
      slaBreachCount: 0, // Pre-provisioned for peak load
      total: reservedIaasTotal,
      formula: `${reservedInstances} inst × ${p.reservedIaas.billingHoursPerMonth}h × ₹${reservedHourlyRate}/hr (40% off) + storage + egress`,
      breakdown: {
        compute: reservedCompute,
        storage: storageCost,
        dataOut: dataOutCost,
      },
    },
    paas: {
      label: "PaaS",
      shortLabel: "PaaS",
      hourlyRate: p.paas.hourlyRate,
      capacityRps: p.paas.capacityRps,
      monthlyInstanceHours: paasInstanceHours,
      slaBreachCount: paasSim.summary.slaBreachCount,
      total: paasTotal,
      formula: `${paasInstanceHours} inst-hrs × ₹${p.paas.hourlyRate}/hr + storage + egress`,
      breakdown: {
        compute: paasCompute,
        storage: storageCost,
        dataOut: dataOutCost,
      },
    },
    saas: {
      label: "SaaS",
      shortLabel: "SaaS",
      perUserMonth: p.saas.perUserMonth,
      capacityRps: "Unlimited",
      slaBreachCount: 0,
      total: saasTotal,
      formula: `${users} users × ₹${p.saas.perUserMonth}/mo + storage + egress`,
      breakdown: {
        subscription: saasSubscription,
        storage: storageCost,
        dataOut: dataOutCost,
      },
    },
    onPremise: {
      label: "On-Premise",
      shortLabel: "On-Premise",
      serversNeeded,
      capacityRps: serversNeeded * p.onPremise.capacityRps,
      oneTimeTotal: serversNeeded * p.onPremise.oneTimeCost,
      amortizationMonths: p.onPremise.amortizationMonths,
      slaBreachCount: 0, // Sized for peak load
      total: onPremiseTotal,
      formula: `${serversNeeded} server(s) × (₹2,40,000/36 + ₹3,000/mo) + storage + egress`,
      breakdown: {
        amortizedHardware,
        powerAndMaintenance,
        storage: storageCost,
        dataOut: dataOutCost,
      },
    },
  };

  // Identify lowest-cost model
  const sorted = Object.entries(models).sort((a, b) => a[1].total - b[1].total);
  const [cheapestModel, cheapestDetails] = sorted[0];

  return {
    configured: true,
    missingFields: [],
    currency: card.meta.currency,
    currencySymbol: card.meta.currencySymbol,
    daysPerMonth: card.meta.daysPerMonth,
    hoursPerMonth,
    selectedIaasTier: tier.id,
    selectedIaasLabel: tier.label,
    monthlyInstanceHours: odInstanceHours,
    storageRatePerGb: p.storagePerGbMonth,
    dataOutRatePerGb: p.dataOutPerGb,
    cheapestModel,
    cheapestLabel: cheapestDetails.label,
    cheapestMonthlyCost: cheapestDetails.total,
    models,
    iaasTierComparison,
  };
}
