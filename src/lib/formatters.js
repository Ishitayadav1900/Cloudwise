/**
 * Display formatting helpers for CloudWise UI.
 * Never assumes a default currency symbol — reads from the estimate/rate card.
 */

export function formatCurrency(amount, symbol = "", decimals = 2) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "—";
  }
  const formatted = Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return symbol ? `${symbol}${formatted}` : formatted;
}

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatGb(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  const num = Number(value);
  if (num >= 1024) {
    return `${(num / 1024).toFixed(2)} TB`;
  }
  return `${formatNumber(num, num % 1 === 0 ? 0 : 1)} GB`;
}

export function formatHour(hour) {
  const h = Number(hour) % 24;
  return `${String(h).padStart(2, "0")}:00`;
}

export function formatDate(dateString) {
  if (!dateString) return "—";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return `${Number(value).toFixed(decimals)}%`;
}

export const MODEL_LABELS = {
  onDemandIaas: "On-Demand IaaS",
  reservedIaas: "Reserved IaaS",
  paas: "PaaS",
  saas: "SaaS",
  onPremise: "On-Premise",
};

export const MODEL_COLORS = {
  onDemandIaas: "#7c3aed",
  reservedIaas: "#6366f1",
  paas: "#06b6d4",
  saas: "#a855f7",
  onPremise: "#f59e0b",
};
