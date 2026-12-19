"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  Users,
  HardDrive,
  ArrowUpRightFromCircle,
  Wallet,
  ArrowRight,
  SlidersHorizontal,
  Activity,
  GitCompareArrows,
  Share2,
} from "lucide-react";
import StatCard from "@/components/dashboard/StatCard";
import OverviewCharts from "@/components/dashboard/OverviewCharts";
import RateCardBanner from "@/components/ui/RateCardBanner";
import { DeploymentBadge, ServiceBadge } from "@/components/ui/Badges";
import {
  formatCurrency,
  formatDate,
  formatGb,
  formatNumber,
  MODEL_LABELS,
} from "@/lib/formatters";

export default function DashboardPage() {
  const [config, setConfig] = useState(null);
  const [scenariosData, setScenariosData] = useState({
    databaseConfigured: false,
    scenarios: [],
    stats: {
      totalScenarios: 0,
      avgMonthlyCost: 0,
      totalUsers: 0,
      totalStorageGb: 0,
      totalDataOutGb: 0,
      byServiceModel: { IaaS: 0, PaaS: 0, SaaS: 0 },
      byDeploymentModel: {
        "Public Cloud": 0,
        "Private Cloud": 0,
        "Hybrid Cloud": 0,
      },
    },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/config").then((r) => r.json()),
      fetch("/api/scenarios").then((r) => r.json()),
    ])
      .then(([cfg, sc]) => {
        setConfig(cfg);
        if (sc && !sc.error) setScenariosData(sc);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = scenariosData.stats;
  const symbol = config?.rateCard?.currencySymbol || "";
  const rateCardConfigured = config?.rateCard?.configured;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Cloud Usage Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Analyze workloads, compare IaaS / PaaS / SaaS / On-Premise costs,
            and simulate 24-hour auto-scaling.
          </p>
        </div>
        <Link
          href="/advisor"
          className="cw-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm"
        >
          <span>Launch Advisor</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Honest banner when rate card is pending */}
      {config && !rateCardConfigured && (
        <RateCardBanner missingFields={config.rateCard?.missingFields || []} />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Saved Scenarios"
          value={loading ? "…" : formatNumber(stats.totalScenarios)}
          subtitle={
            scenariosData.storageMode === "neon"
              ? "Stored in Neon Postgres"
              : scenariosData.storageMode === "local-dev"
                ? "Local dev store active"
                : "Connect DATABASE_URL to save"
          }
          icon={BookmarkCheck}
          accent="purple"
        />
        <StatCard
          title="Total Users Modeled"
          value={loading ? "…" : formatNumber(stats.totalUsers)}
          subtitle="Across saved scenarios"
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Provisioned Storage"
          value={loading ? "…" : formatGb(stats.totalStorageGb)}
          subtitle="Cumulative workload storage"
          icon={HardDrive}
          accent="cyan"
        />
        <StatCard
          title="Monthly Data-Out"
          value={loading ? "…" : formatGb(stats.totalDataOutGb)}
          subtitle="Cumulative egress traffic"
          icon={ArrowUpRightFromCircle}
          accent="amber"
        />
        <StatCard
          title="Avg Best Cost"
          value={
            loading
              ? "…"
              : rateCardConfigured && stats.totalScenarios > 0
                ? formatCurrency(stats.avgMonthlyCost, symbol)
                : "₹0.00"
          }
          subtitle={
            stats.totalScenarios > 0
              ? "Lowest model per scenario"
              : "ABES Cloud rate card loaded"
          }
          icon={Wallet}
          accent="emerald"
        />
      </div>

      {/* Overview Charts */}
      <OverviewCharts stats={stats} />

      {/* Quick Action Modules */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/advisor"
          className="cw-card group p-5 transition hover:border-purple-500/50"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300 ring-1 ring-purple-500/30">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-white group-hover:text-purple-300">
            Service Model &amp; Cost Advisor
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Enter users, 24h traffic, storage, egress, OS control, and campus
            data rules for an instant recommendation and 5-model cost breakdown.
          </p>
        </Link>

        <Link
          href="/simulator"
          className="cw-card group p-5 transition hover:border-cyan-500/50"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
            <Activity className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-white group-hover:text-cyan-300">
            24-Hour Auto-Scaling Simulator
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Visualize hourly traffic curves, provisioned instance counts, and
            scale-out / scale-in events over a full day cycle.
          </p>
        </Link>

        <Link
          href="/compare"
          className="cw-card group p-5 transition hover:border-indigo-500/50"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30">
            <GitCompareArrows className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-white group-hover:text-indigo-300">
            Side-by-Side Comparison
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Compare any two saved scenarios head-to-head with cost delta charts
            and traffic curve overlays.
          </p>
        </Link>
      </div>

      {/* Recent Saved Scenarios */}
      <div className="cw-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#243054] px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Recent Saved Scenarios
            </h2>
            <p className="text-xs text-slate-400">
              Latest workload evaluations persisted in Neon PostgreSQL
            </p>
          </div>
          <Link
            href="/scenarios"
            className="text-xs font-medium text-purple-300 hover:text-purple-200"
          >
            View all →
          </Link>
        </div>

        {scenariosData.scenarios.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-400">
            {scenariosData.storageMode === "neon" ||
            scenariosData.storageMode === "local-dev"
              ? "No scenarios saved yet. Run an estimate in the Advisor and save it to view history, share links, and comparisons."
              : "Neon PostgreSQL is not configured yet. Add DATABASE_URL to .env.local and run db/schema.sql to enable saved scenarios and shareable links."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#090e1f]/70 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-6 py-3">Scenario</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Recommended</th>
                  <th className="px-4 py-3">Lowest Model</th>
                  <th className="px-4 py-3">Monthly Cost</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-6 py-3 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#243054]/70">
                {scenariosData.scenarios.slice(0, 5).map((s) => (
                  <tr
                    key={s.id}
                    className="transition hover:bg-[#161f38]/50"
                  >
                    <td className="px-6 py-3.5 font-medium text-white">
                      {s.name}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-300">
                      {formatNumber(s.inputs?.users)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <ServiceBadge model={s.recommended_service} />
                        <DeploymentBadge model={s.recommended_deployment} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {MODEL_LABELS[s.cheapest_model] || s.cheapest_model}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-emerald-300">
                      {formatCurrency(
                        s.cheapest_monthly_cost,
                        s.estimate_result?.costs?.currencySymbol || symbol
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-400">
                      {formatDate(s.created_at)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href={`/share/${s.share_code}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#161f38] px-2.5 py-1 text-[11px] font-medium text-purple-300 ring-1 ring-[#2d3b66] hover:bg-purple-500/20"
                      >
                        <Share2 className="h-3 w-3" />
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
