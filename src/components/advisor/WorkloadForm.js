"use client";

import { useState } from "react";
import {
  Users,
  HardDrive,
  ArrowUpRightFromCircle,
  ShieldCheck,
  TerminalSquare,
  Sparkles,
  RotateCcw,
} from "lucide-react";

/**
 * Neutral default starter workload (inputs only — ZERO pricing values).
 * Users can edit every single value and all 24 hourly traffic points freely.
 */
export const DEFAULT_WORKLOAD = {
  users: 250,
  storageGb: 100,
  dataOutGb: 50,
  osLevelControl: false,
  campusDataRequired: false,
  iaasTier: "small",
  traffic24h: [
    15, 12, 10, 8, 10, 18, 35, 60, 95, 130, 150, 145, 120, 135, 155, 160, 140,
    110, 85, 65, 50, 38, 26, 18,
  ],
};

// Pattern generators (shape multipliers applied to the user's entered peak/base)
const TRAFFIC_PATTERNS = {
  campus: [
    10, 8, 6, 6, 8, 15, 30, 65, 100, 140, 160, 150, 110, 145, 165, 155, 130,
    95, 70, 50, 35, 25, 18, 12,
  ],
  steady: Array(24).fill(100),
  examSpike: [
    20, 18, 15, 15, 20, 30, 50, 90, 220, 280, 260, 190, 120, 240, 290, 250,
    160, 100, 70, 55, 45, 35, 28, 22,
  ],
};

export default function WorkloadForm({
  values,
  onChange,
  onSubmit,
  loading = false,
  trafficUnit = null,
}) {
  const [showAllHours, setShowAllHours] = useState(true);
  const [validationError, setValidationError] = useState("");

  const updateField = (key, val) => {
    setValidationError("");
    onChange({ ...values, [key]: val });
  };

  const updateHour = (hour, raw) => {
    const parsed = raw === "" ? 0 : Math.max(0, Number(raw));
    const next = [...values.traffic24h];
    next[hour] = Number.isFinite(parsed) ? parsed : 0;
    onChange({ ...values, traffic24h: next });
  };

  const applyPattern = (patternKey) => {
    setValidationError("");
    onChange({ ...values, traffic24h: [...TRAFFIC_PATTERNS[patternKey]] });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!values.users || Number(values.users) <= 0) {
      setValidationError("Please enter a valid number of users (> 0).");
      return;
    }
    if (Number(values.storageGb) < 0 || Number(values.dataOutGb) < 0) {
      setValidationError("Storage and Data-out values cannot be negative.");
      return;
    }
    setValidationError("");
    onSubmit();
  };

  return (
    <form onSubmit={handleFormSubmit} className="cw-card space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Workload Requirements
          </h2>
          <p className="text-xs text-slate-400">
            Configure your application load, storage, egress, and control needs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_WORKLOAD })}
          className="cw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Primary Numeric Inputs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Users className="h-3.5 w-3.5 text-purple-400" />
            Total Users
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={values.users}
            onChange={(e) => updateField("users", Number(e.target.value))}
            className="cw-input w-full px-3.5 py-2.5 text-sm"
            placeholder="e.g. 250"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <HardDrive className="h-3.5 w-3.5 text-indigo-400" />
            Storage (GB)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={values.storageGb}
            onChange={(e) => updateField("storageGb", Number(e.target.value))}
            className="cw-input w-full px-3.5 py-2.5 text-sm"
            placeholder="e.g. 100"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <ArrowUpRightFromCircle className="h-3.5 w-3.5 text-cyan-400" />
            Data-Out / Egress (GB/mo)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={values.dataOutGb}
            onChange={(e) => updateField("dataOutGb", Number(e.target.value))}
            className="cw-input w-full px-3.5 py-2.5 text-sm"
            placeholder="e.g. 50"
            required
          />
        </div>
      </div>

      {/* IaaS Instance Tier Selector (official ABES Cloud tiers) */}
      <div>
        <label className="mb-2 block text-xs font-medium text-slate-300">
          IaaS Instance Tier (used for On-Demand &amp; Reserved IaaS comparison)
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: "small", label: "IaaS Small", rate: "₹4/hr", cap: "100 req/s" },
            { id: "medium", label: "IaaS Medium", rate: "₹8/hr", cap: "200 req/s" },
            { id: "large", label: "IaaS Large", rate: "₹16/hr", cap: "400 req/s" },
          ].map((tier) => {
            const active = (values.iaasTier || "small") === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => updateField("iaasTier", tier.id)}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? "border-purple-500/70 bg-purple-500/15 ring-1 ring-purple-500/40"
                    : "border-[#243054] bg-[#090e1f] hover:border-[#334373]"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{tier.label}</span>
                  <span className="font-mono text-purple-300">{tier.rate}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Capacity: {tier.cap} (70% target)
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Boolean Requirement Toggles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => updateField("osLevelControl", !values.osLevelControl)}
          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
            values.osLevelControl
              ? "border-purple-500/60 bg-purple-500/15"
              : "border-[#243054] bg-[#090e1f] hover:border-[#334373]"
          }`}
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              values.osLevelControl
                ? "bg-purple-600 text-white"
                : "bg-[#161f38] text-slate-400"
            }`}
          >
            <TerminalSquare className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">
                OS-Level Control Required
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  values.osLevelControl
                    ? "bg-purple-500/30 text-purple-200"
                    : "bg-slate-700/60 text-slate-300"
                }`}
              >
                {values.osLevelControl ? "Yes" : "No"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Enable if you need root SSH access, custom kernel modules, or full
              OS configuration.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            updateField("campusDataRequired", !values.campusDataRequired)
          }
          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
            values.campusDataRequired
              ? "border-indigo-500/60 bg-indigo-500/15"
              : "border-[#243054] bg-[#090e1f] hover:border-[#334373]"
          }`}
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              values.campusDataRequired
                ? "bg-indigo-600 text-white"
                : "bg-[#161f38] text-slate-400"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">
                Campus Data Residency
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  values.campusDataRequired
                    ? "bg-indigo-500/30 text-indigo-200"
                    : "bg-slate-700/60 text-slate-300"
                }`}
              >
                {values.campusDataRequired ? "Required" : "Not Required"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Enable if student/campus records must stay inside campus-managed
              infrastructure.
            </p>
          </div>
        </button>
      </div>

      {/* 24-Hour Traffic Profile Editor */}
      <div className="rounded-xl border border-[#243054] bg-[#090e1f]/80 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              24-Hour Traffic Profile
            </h3>
            <p className="text-xs text-slate-400">
              Hourly load values{" "}
              {trafficUnit ? (
                <span>
                  in <code className="text-purple-300">{trafficUnit}</code>
                </span>
              ) : (
                <span>(unit set by official ABES Cloud parameters)</span>
              )}
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPattern("campus")}
              className="rounded-md bg-[#161f38] px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-[#2d3b66] hover:text-white"
            >
              Campus Day
            </button>
            <button
              type="button"
              onClick={() => applyPattern("steady")}
              className="rounded-md bg-[#161f38] px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-[#2d3b66] hover:text-white"
            >
              Steady
            </button>
            <button
              type="button"
              onClick={() => applyPattern("examSpike")}
              className="rounded-md bg-[#161f38] px-2.5 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-[#2d3b66] hover:text-white"
            >
              Exam Spike
            </button>
            <button
              type="button"
              onClick={() => setShowAllHours((s) => !s)}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-purple-300 hover:underline"
            >
              {showAllHours ? "Hide Grid" : "Edit 24h"}
            </button>
          </div>
        </div>

        {showAllHours && (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {values.traffic24h.map((val, hour) => (
              <div key={hour} className="flex flex-col">
                <label className="mb-1 text-center font-mono text-[10px] text-slate-400">
                  {String(hour).padStart(2, "0")}:00
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={val}
                  onChange={(e) => updateHour(hour, e.target.value)}
                  className="cw-input px-2 py-1.5 text-center font-mono text-xs"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {validationError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
          {validationError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          disabled={loading}
          className="cw-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? "Analyzing Workload..." : "Run CloudWise Estimate"}
        </button>
      </div>
    </form>
  );
}
