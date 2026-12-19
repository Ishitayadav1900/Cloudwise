"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, Check, ArrowLeft, Share2 } from "lucide-react";
import RecommendationCard from "@/components/advisor/RecommendationCard";
import CostComparison from "@/components/advisor/CostComparison";
import ScalingCharts from "@/components/simulator/ScalingCharts";
import Toast from "@/components/ui/Toast";
import { formatDate, formatGb, formatNumber } from "@/lib/formatters";

export default function ShareScenarioPage() {
  const params = useParams();
  const id = params?.id;
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/scenarios/${id}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Scenario not found.");
        setScenario(json.scenario);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setToast({ message: "Shareable link copied!", type: "success" });
    setTimeout(() => {
      setCopied(false);
      setToast(null);
    }, 2500);
  };

  if (loading) {
    return (
      <div className="cw-card p-12 text-center text-sm text-slate-400">
        Loading shared scenario...
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="cw-card p-12 text-center">
        <h1 className="text-lg font-semibold text-white">
          Scenario Not Available
        </h1>
        <p className="mt-2 text-xs text-slate-400">{error}</p>
        <Link
          href="/scenarios"
          className="cw-btn-secondary mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  const estimate = scenario.estimate_result || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-medium text-purple-300 ring-1 ring-purple-500/30">
            <Share2 className="h-3 w-3" />
            Shared Scenario Report • {scenario.share_code}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            {scenario.name}
          </h1>
          {scenario.description && (
            <p className="mt-1 text-sm text-slate-400">
              {scenario.description}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Saved on {formatDate(scenario.created_at)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="cw-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy URL"}
          </button>
          <Link
            href="/advisor"
            className="cw-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            Create New Estimate
          </Link>
        </div>
      </div>

      {/* Workload Inputs Summary */}
      <div className="cw-card grid grid-cols-2 gap-4 p-5 sm:grid-cols-5">
        <div>
          <div className="text-[11px] text-slate-400 uppercase">Users</div>
          <div className="mt-1 font-mono text-base font-bold text-white">
            {formatNumber(scenario.inputs?.users)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 uppercase">Storage</div>
          <div className="mt-1 font-mono text-base font-bold text-white">
            {formatGb(scenario.inputs?.storageGb)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 uppercase">Data-Out</div>
          <div className="mt-1 font-mono text-base font-bold text-white">
            {formatGb(scenario.inputs?.dataOutGb)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 uppercase">
            OS Control
          </div>
          <div className="mt-1 text-sm font-semibold text-white">
            {scenario.inputs?.osLevelControl ? "Required" : "Not Needed"}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400 uppercase">
            Campus Data
          </div>
          <div className="mt-1 text-sm font-semibold text-white">
            {scenario.inputs?.campusDataRequired ? "Required" : "Not Required"}
          </div>
        </div>
      </div>

      <RecommendationCard recommendation={estimate.recommendation} />
      <CostComparison costs={estimate.costs} />
      <ScalingCharts
        scaling={estimate.scaling}
        trafficUnit={estimate.scaling?.parameters?.trafficUnit}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
