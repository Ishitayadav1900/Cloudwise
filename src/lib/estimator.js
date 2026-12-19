/**
 * Unified Estimator Pipeline
 * --------------------------
 * Runs validation → 24-hour auto-scaling + SLA detection → exact 5-model
 * monthly cost calculation → transparent rule-based recommendation.
 */

import {
  RATE_CARD,
  getMissingRateCardFields,
  isRateCardConfigured,
} from "@/config/rateCard";
import { validateWorkloadInput } from "@/lib/validation";
import { simulateAutoScaling } from "@/lib/autoScaler";
import { calculateMonthlyCosts } from "@/lib/costCalculator";
import { recommendCloudModels } from "@/lib/recommendations";

export function runEstimate(rawInput, card = RATE_CARD) {
  const validation = validateWorkloadInput(rawInput);
  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      errors: validation.errors,
    };
  }

  const inputs = validation.data;
  const scaling = simulateAutoScaling(inputs.traffic24h, inputs.iaasTier, card);
  const costs = calculateMonthlyCosts(inputs, scaling, card);
  const recommendation = recommendCloudModels(inputs, scaling, costs, card);

  return {
    ok: true,
    status: 200,
    result: {
      rateCardConfigured: isRateCardConfigured(card),
      rateCardName: card.meta.name,
      rateCardVersion: card.meta.version,
      missingRateCardFields: getMissingRateCardFields(card),
      inputs,
      recommendation,
      scaling,
      costs,
      computedAt: new Date().toISOString(),
    },
  };
}
