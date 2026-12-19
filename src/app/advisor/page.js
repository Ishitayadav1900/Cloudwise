"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Save, Share2, Check, Copy, ExternalLink } from "lucide-react";
import WorkloadForm, { DEFAULT_WORKLOAD } from "@/components/advisor/WorkloadForm";
import RecommendationCard from "@/components/advisor/RecommendationCard";
import CostComparison from "@/components/advisor/CostComparison";
import ScalingCharts from "@/components/simulator/ScalingCharts";
import RateCardBanner from "@/components/ui/RateCardBanner";
import Toast from "@/components/ui/Toast";

export default function AdvisorPage() {
  const [config, setConfig] = useState(null);
  const [workload, setWorkload] = useState({ ...DEFAULT_WORKLOAD });
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scenarioName, setScenarioName] = useState("");
  const [scenarioDesc, setScenarioDesc] = useState("");
  const [savedScenario, setSavedScenario] = useState(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {});
  }, []);

  const runEstimateRequest = async () => {
    setLoading(true);
    setSavedScenario(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(
          data.details?.join(" ") || data.error || "Estimate failed.",
          "error"
        );
        return;
      }
      setEstimate(data);
    } catch {
      showToast("Network error while calling POST /api/estimate.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!scenarioName.trim()) {
      showToast("Please enter a scenario name before saving.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName.trim(),
          description: scenarioDesc.trim(),
          inputs: workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not save scenario.", "error");
        return;
      }
      setSavedScenario(data.scenario);
      showToast("Scenario saved to Neon PostgreSQL!");
    } catch {
      showToast("Network error while saving scenario.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!savedScenario) return;
    const url = `${window.location.origin}/share/${savedScenario.share_code}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    showToast("Shareable URL copied to clipboard!");
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Cloud Model &amp; Cost Advisor
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Submit your workload via <code className="font-mono text-purple-300">POST /api/estimate</code>{" "}
          for recommendations, monthly cost comparison, and 24-hour auto-scaling.
        </p>
      </div>

      {config && !config.rateCard?.configured && (
        <RateCardBanner missingFields={config.rateCard?.missingFields || []} />
      )}

      {/* Workload Form */}
      <WorkloadForm
        values={workload}
        onChange={setWorkload}
        onSubmit={runEstimateRequest}
        loading={loading}
        trafficUnit={config?.rateCard?.trafficUnit}
      />

      {/* Results */}
      {estimate && (
        <div className="space-y-6">
          <RecommendationCard recommendation={estimate.recommendation} />

          <CostComparison costs={estimate.costs} />

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-white">
              24-Hour Auto-Scaling Simulation
            </h2>
            <ScalingCharts
              scaling={estimate.scaling}
              trafficUnit={config?.rateCard?.trafficUnit}
            />
          </div>

          {/* Save Scenario Card */}
          <div className="cw-card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Save Scenario &amp; Generate Share Link
                </h3>
                <p className="text-xs text-slate-400">
                  Persists this workload and computed estimate in Neon PostgreSQL.
                </p>
              </div>
              {config?.storageMode === "local-dev" && (
                <span className="rounded-full bg-indigo-500/20 px-2.5 py-1 text-[11px] text-indigo-200 ring-1 ring-indigo-500/30">
                  Local Dev Store (until Neon DB is connected)
                </span>
              )}
              {!config?.storageAvailable && (
                <span className="rounded-full bg-slate-700/60 px-2.5 py-1 text-[11px] text-slate-300">
                  DATABASE_URL not configured
                </span>
              )}
            </div>

            <form
              onSubmit={handleSaveScenario}
              className="grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Scenario Name
                </label>
                <input
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="e.g. Campus LMS Peak Day"
                  className="cw-input w-full px-3.5 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={scenarioDesc}
                  onChange={(e) => setScenarioDesc(e.target.value)}
                  placeholder="e.g. Semester exam portal load"
                  className="cw-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={saving || !estimate.costs?.configured || !config?.storageAvailable}
                  className="cw-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2 text-sm"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Scenario"}
                </button>
              </div>
            </form>

            {!config?.storageAvailable && (
              <p className="mt-3 text-xs text-amber-300/90">
                Set DATABASE_URL in .env.local and run db/schema.sql to enable
                saving scenarios in production.
              </p>
            )}

            {savedScenario && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs">
                <div className="flex items-center gap-2 text-emerald-200">
                  <Share2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    Saved! Shareable link:{" "}
                    <code className="rounded bg-black/30 px-2 py-0.5 font-mono text-emerald-100">
                      /share/{savedScenario.share_code}
                    </code>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="cw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Copied" : "Copy Link"}
                  </button>
                  <Link
                    href={`/share/${savedScenario.share_code}`}
                    className="cw-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View Shared Page
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
