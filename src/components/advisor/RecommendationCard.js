"use client";

import { CheckCircle2, Layers, Shield, TrendingUp } from "lucide-react";
import { DeploymentBadge, ServiceBadge } from "@/components/ui/Badges";

export default function RecommendationCard({ recommendation }) {
  if (!recommendation) return null;

  const { serviceModel, deploymentModel, scores, reasons, deploymentReasons, trafficStats } =
    recommendation;

  const maxScore = Math.max(1, ...Object.values(scores || { IaaS: 1, PaaS: 1, SaaS: 1 }));

  return (
    <div className="cw-card overflow-hidden p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-purple-400 uppercase">
            CloudWise Recommendation
          </p>
          <h3 className="mt-1 text-xl font-bold text-white">
            {serviceModel} on {deploymentModel}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ServiceBadge model={serviceModel} />
          <DeploymentBadge model={deploymentModel} />
        </div>
      </div>

      {/* Score Breakdown Bars */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Object.entries(scores || {}).map(([model, score]) => {
          const isWinner = model === serviceModel;
          const pct = Math.round((score / maxScore) * 100);
          return (
            <div
              key={model}
              className={`rounded-xl border p-3.5 ${
                isWinner
                  ? "border-purple-500/50 bg-purple-500/10"
                  : "border-[#243054] bg-[#090e1f]"
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{model}</span>
                <span className="font-mono text-slate-300">{score} pts</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#161f38]">
                <div
                  className={`h-full rounded-full transition-all ${
                    isWinner
                      ? "bg-gradient-to-r from-purple-500 to-indigo-400"
                      : "bg-slate-600"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Traffic Profile Snapshot */}
      {trafficStats && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-[#090e1f] px-3 py-2 ring-1 ring-[#243054]">
            <div className="text-[11px] text-slate-400">Peak Load</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white">
              {trafficStats.peakTraffic}
            </div>
          </div>
          <div className="rounded-lg bg-[#090e1f] px-3 py-2 ring-1 ring-[#243054]">
            <div className="text-[11px] text-slate-400">Average Load</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white">
              {trafficStats.avgTraffic}
            </div>
          </div>
          <div className="rounded-lg bg-[#090e1f] px-3 py-2 ring-1 ring-[#243054]">
            <div className="text-[11px] text-slate-400">Minimum Load</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white">
              {trafficStats.minTraffic}
            </div>
          </div>
          <div className="rounded-lg bg-[#090e1f] px-3 py-2 ring-1 ring-[#243054]">
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <TrendingUp className="h-3 w-3 text-cyan-400" />
              Peak / Avg
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-cyan-300">
              {trafficStats.peakToAvgRatio}x
            </div>
          </div>
        </div>
      )}

      {/* Reasoning Lists (Viva-ready explanation!) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#243054] bg-[#090e1f]/70 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-purple-300 uppercase">
            <Layers className="h-3.5 w-3.5" />
            Why {serviceModel}?
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            {(reasons || []).map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-400" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#243054] bg-[#090e1f]/70 p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-300 uppercase">
            <Shield className="h-3.5 w-3.5" />
            Why {deploymentModel}?
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            {(deploymentReasons || []).map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
