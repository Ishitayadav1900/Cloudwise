/**
 * CloudWise Rate Card & System Parameters (SINGLE SOURCE OF TRUTH)
 * -------------------------------------------------------------------------
 * Contains the EXACT official ABES Cloud rate card and system parameters
 * from the CloudWise Problem Statement.
 *
 * RULE: Do NOT modify, approximate, or invent any pricing value here.
 */

export const RATE_CARD = {
  meta: {
    name: "ABES Cloud Official Rate Card",
    version: "official-v1",
    currency: "INR",
    currencySymbol: "₹",
    daysPerMonth: 30,
    hoursPerDay: 24,
    hoursPerMonth: 720, // 30 days × 24 hours
    trafficUnit: "req/s",
  },

  /**
   * Official pricing rates (all in INR / ₹).
   */
  pricing: {
    iaasTiers: {
      small: {
        id: "small",
        label: "IaaS Small",
        hourlyRate: 4, // ₹4 / hour
        capacityRps: 100, // 100 requests / second
      },
      medium: {
        id: "medium",
        label: "IaaS Medium",
        hourlyRate: 8, // ₹8 / hour
        capacityRps: 200, // 200 requests / second
      },
      large: {
        id: "large",
        label: "IaaS Large",
        hourlyRate: 16, // ₹16 / hour
        capacityRps: 400, // 400 requests / second
      },
    },
    defaultIaasTier: "small",

    reservedIaas: {
      discountPercent: 40, // 40% discount vs on-demand IaaS
      billingHoursPerMonth: 720, // Charged for all 720 hours per month
      sameCapacityAsOnDemand: true,
    },

    paas: {
      hourlyRate: 6, // ₹6 / hour per instance
      capacityRps: 150, // 150 requests / second
      scaleStep: 1, // Scales one instance at a time
    },

    saas: {
      perUserMonth: 150, // ₹150 / user / month
      unlimitedCapacity: true,
    },

    onPremise: {
      oneTimeCost: 240000, // ₹2,40,000 one-time cost per server
      amortizationMonths: 36, // Amortized over 36 months
      powerAndMaintenanceMonth: 3000, // ₹3,000 / month per server
      capacityRps: 400, // 400 requests / second per server
    },

    // Global metered rates
    storagePerGbMonth: 2, // ₹2 / GB / month
    dataOutPerGb: 5, // ₹5 / GB transfer out
  },

  /**
   * Official auto-scaling & SLA parameters.
   */
  autoScaling: {
    targetUtilization: 0.7, // 70% target utilization per instance
    minInstances: 1, // Minimum 1 instance at every hour
    scaleUpDelayHours: 1, // New instances serve traffic only from the next hour
  },

  /**
   * Transparent decision rules used by the recommendation engine and
   * explained step-by-step on the /how-we-decide page.
   */
  recommendations: {
    saasMaxUsersHint: null, // Not invented; recommendations are cost + requirement driven
    osControlForces: "IaaS",
    campusDataForcesDeployment: "Hybrid / Private",
  },
};

export const IAAS_TIER_ORDER = ["small", "medium", "large"];

export function getIaasTier(tierKey, card = RATE_CARD) {
  const tiers = card.pricing.iaasTiers;
  return tiers[tierKey] || tiers[card.pricing.defaultIaasTier] || tiers.small;
}

export function getMissingRateCardFields(card = RATE_CARD) {
  const missing = [];
  if (!card?.meta?.currency) missing.push("meta.currency");
  if (!card?.meta?.currencySymbol) missing.push("meta.currencySymbol");
  if (!card?.meta?.hoursPerMonth) missing.push("meta.hoursPerMonth");
  if (!card?.pricing?.iaasTiers?.small?.hourlyRate)
    missing.push("pricing.iaasTiers.small.hourlyRate");
  if (!card?.pricing?.iaasTiers?.medium?.hourlyRate)
    missing.push("pricing.iaasTiers.medium.hourlyRate");
  if (!card?.pricing?.iaasTiers?.large?.hourlyRate)
    missing.push("pricing.iaasTiers.large.hourlyRate");
  if (card?.pricing?.reservedIaas?.discountPercent === undefined)
    missing.push("pricing.reservedIaas.discountPercent");
  if (!card?.pricing?.paas?.hourlyRate) missing.push("pricing.paas.hourlyRate");
  if (!card?.pricing?.saas?.perUserMonth)
    missing.push("pricing.saas.perUserMonth");
  if (!card?.pricing?.onPremise?.oneTimeCost)
    missing.push("pricing.onPremise.oneTimeCost");
  if (card?.pricing?.storagePerGbMonth === undefined)
    missing.push("pricing.storagePerGbMonth");
  if (card?.pricing?.dataOutPerGb === undefined)
    missing.push("pricing.dataOutPerGb");
  if (!card?.autoScaling?.targetUtilization)
    missing.push("autoScaling.targetUtilization");
  return missing;
}

export function isRateCardConfigured(card = RATE_CARD) {
  return getMissingRateCardFields(card).length === 0;
}
