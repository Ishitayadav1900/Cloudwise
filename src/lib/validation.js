/**
 * Workload Input Validation
 * -------------------------
 * Validates request payloads for POST /api/estimate, POST /api/scenarios,
 * and the frontend Advisor form.
 */

const VALID_TIERS = ["small", "medium", "large"];

export function validateWorkloadInput(raw = {}) {
  const errors = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errors: ["Request body must be a JSON object."],
      data: null,
    };
  }

  // 1. Users count
  const users = Number(raw.users);
  if (!Number.isFinite(users) || users <= 0) {
    errors.push("users must be a positive number.");
  }

  // 2. 24-hour traffic array (exactly 24 non-negative numbers in req/s)
  const traffic24h = raw.traffic24h;
  let normalizedTraffic = [];
  if (!Array.isArray(traffic24h) || traffic24h.length !== 24) {
    errors.push("traffic24h must be an array of exactly 24 hourly numbers (req/s).");
  } else {
    normalizedTraffic = traffic24h.map((value, hour) => {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) {
        errors.push(`traffic24h[${hour}] must be a non-negative number.`);
        return 0;
      }
      return n;
    });
  }

  // 3. Storage (GB)
  const storageGb = Number(raw.storageGb);
  if (!Number.isFinite(storageGb) || storageGb < 0) {
    errors.push("storageGb must be a non-negative number.");
  }

  // 4. Data-out / Egress (GB per month)
  const dataOutGb = Number(raw.dataOutGb);
  if (!Number.isFinite(dataOutGb) || dataOutGb < 0) {
    errors.push("dataOutGb must be a non-negative number.");
  }

  // 5. OS-level control requirement (boolean)
  if (typeof raw.osLevelControl !== "boolean") {
    errors.push("osLevelControl must be a boolean (true or false).");
  }

  // 6. Campus data / data residency requirement (boolean)
  if (typeof raw.campusDataRequired !== "boolean") {
    errors.push("campusDataRequired must be a boolean (true or false).");
  }

  // 7. Optional IaaS tier selector ("small" | "medium" | "large")
  const iaasTier = raw.iaasTier ? String(raw.iaasTier).toLowerCase() : "small";
  if (!VALID_TIERS.includes(iaasTier)) {
    errors.push("iaasTier must be one of: small, medium, large.");
  }

  if (errors.length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: [],
    data: {
      users: Math.round(users),
      traffic24h: normalizedTraffic,
      storageGb,
      dataOutGb,
      osLevelControl: raw.osLevelControl,
      campusDataRequired: raw.campusDataRequired,
      iaasTier,
    },
  };
}

/**
 * Validates metadata when saving a scenario.
 */
export function validateScenarioMetadata(raw = {}) {
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";

  const errors = [];
  if (name.length < 2) {
    errors.push("Scenario name must be at least 2 characters.");
  }
  if (name.length > 120) {
    errors.push("Scenario name must be 120 characters or fewer.");
  }
  if (description.length > 500) {
    errors.push("Description must be 500 characters or fewer.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { name, description },
  };
}
