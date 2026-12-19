"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { GitCompareArrows } from "lucide-react";
import { DeploymentBadge, ServiceBadge } from "@/components/ui/Badges";
import ChartTooltip from "@/components/ui/ChartTooltip";
import {
  formatCurrency,
  formatGb,
  formatNumber,
  MODEL_LABELS,
} from "@/lib/formatters";

const MODEL_KEYS = [
  "onDemandIaas",
  "reservedIaas",
  "paas",
  "saas",
  "onPremise",
];

export default function ComparePage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((json) => {
        const list = json.scenarios || [];
        setScenarios(list);
        if (list.length >= 1) setLeftId(list[0].id);
        if (list.length >= 2) setRightId(list[1].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const left = scenarios.find((s) => s.id === leftId);
  const right = scenarios.find((s) => s.id === rightId);

  const symbol =
    left?.estimate_result?.costs?.currencySymbol ||
    right?.estimate_result?.costs?.currencySymbol ||
    "";

  const costComparisonData =
    left && right
      ? MODEL_KEYS.map((k) => ({
          model: MODEL_LABELS[k],
          [left.name]: left.estimate_result?.costs?.models?.[k]?.total ?? 0,
          [right.name]: right.estimate_result?.costs?.models?.[k]?.total ?? 0,
        }))
      : [];

  const trafficOverlayData =
    left && right
      ? Array.from({ length: 24 }, (_, hour) => ({
          label: `${String(hour).padStart(2, "0")}:00`,
          [left.name]: left.inputs?.traffic24h?.[hour] ?? 0,
          [right.name]: right.inputs?.traffic24h?.[hour] ?? 0,
        }))
      : [];

  const costDelta =
    left && right
      ? Number(right.cheapest_monthly_cost) - Number(left.cheapest_monthly_cost)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Side-by-Side Scenario Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Compare workload specs, recommended models, monthly costs, and 24-hour
          traffic curves across any two saved scenarios.
        </p>
      </div>

      {loading ? (
        <div className="cw-card p-10 text-center text-sm text-slate-400">
          Loading saved scenarios...
        </div>
      ) : scenarios.length < 2 ? (
        <div className="cw-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <GitCompareArrows className="mb-3 h-10 w-10 text-indigo-400/70" />
          <h2 className="text-base font-semibold text-white">
            Save at least 2 scenarios to compare
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Once two or more scenarios are saved in Neon PostgreSQL, you can
            compare them head-to-head with cost delta charts and traffic overlays.
          </p>
          <Link
            href="/advisor"
            className="cw-btn-primary mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            Create Scenarios in Advisor
          </Link>
        </div>
      ) : (
        <>
          {/* Scenario Selectors */}
          <div className="cw-card grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-purple-300 uppercase">
                Scenario A
              </label>
              <select
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="cw-input w-full px-3.5 py-2.5 text-sm"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommended_service} •{" "}
                    {formatCurrency(
                      s.cheapest_monthly_cost,
                      s.estimate_result?.costs?.currencySymbol || ""
                    )}
                    /mo)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-cyan-300 uppercase">
                Scenario B
              </label>
              <select
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="cw-input w-full px-3.5 py-2.5 text-sm"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommended_service} •{" "}
                    {formatCurrency(
                      s.cheapest_monthly_cost,
                      s.estimate_result?.costs?.currencySymbol || ""
                    )}
                    /mo)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {left && right && (
            <>
              {/* Delta Summary */}
              <div className="cw-card grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                <div className="rounded-xl bg-[#090e1f] p-4 ring-1 ring-purple-500/30">
                  <div className="text-xs text-purple-300">
                    Scenario A — Best Monthly
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">
                    {formatCurrency(left.cheapest_monthly_cost, symbol)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <ServiceBadge model={left.recommended_service} />
                    <DeploymentBadge model={left.recommended_deployment} />
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl bg-[#090e1f] p-4 text-center ring-1 ring-[#243054]">
                  <div className="text-xs text-slate-400 uppercase">
                    Monthly Cost Difference (B − A)
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-bold ${
                      costDelta < 0
                        ? "text-emerald-300"
                        : costDelta > 0
                          ? "text-amber-300"
                          : "text-slate-200"
                    }`}
                  >
                    {costDelta > 0 ? "+" : ""}
                    {formatCurrency(costDelta, symbol)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {costDelta === 0
                      ? "Identical lowest monthly cost"
                      : costDelta < 0
                        ? `${right.name} is cheaper`
                        : `${left.name} is cheaper`}
                  </div>
                </div>

                <div className="rounded-xl bg-[#090e1f] p-4 ring-1 ring-cyan-500/30">
                  <div className="text-xs text-cyan-300">
                    Scenario B — Best Monthly
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold text-white">
                    {formatCurrency(right.cheapest_monthly_cost, symbol)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <ServiceBadge model={right.recommended_service} />
                    <DeploymentBadge model={right.recommended_deployment} />
                  </div>
                </div>
              </div>

              {/* Side-by-Side Specs Table */}
              <div className="cw-card overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#090e1f]/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    <tr>
                      <th className="px-5 py-3">Parameter</th>
                      <th className="px-5 py-3 text-purple-300">{left.name}</th>
                      <th className="px-5 py-3 text-cyan-300">{right.name}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#243054]/70">
                    <tr>
                      <td className="px-5 py-3 text-slate-400">Users</td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatNumber(left.inputs?.users)}
                      </td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatNumber(right.inputs?.users)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-slate-400">Storage</td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatGb(left.inputs?.storageGb)}
                      </td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatGb(right.inputs?.storageGb)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-slate-400">
                        Data-Out / Egress
                      </td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatGb(left.inputs?.dataOutGb)}
                      </td>
                      <td className="px-5 py-3 font-mono text-white">
                        {formatGb(right.inputs?.dataOutGb)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-slate-400">
                        OS-Level Control
                      </td>
                      <td className="px-5 py-3 text-white">
                        {left.inputs?.osLevelControl ? "Required" : "Not Needed"}
                      </td>
                      <td className="px-5 py-3 text-white">
                        {right.inputs?.osLevelControl
                          ? "Required"
                          : "Not Needed"}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-slate-400">
                        Campus Data Residency
                      </td>
                      <td className="px-5 py-3 text-white">
                        {left.inputs?.campusDataRequired
                          ? "Required"
                          : "Not Required"}
                      </td>
                      <td className="px-5 py-3 text-white">
                        {right.inputs?.campusDataRequired
                          ? "Required"
                          : "Not Required"}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-slate-400">
                        Lowest-Cost Model
                      </td>
                      <td className="px-5 py-3 text-emerald-300">
                        {MODEL_LABELS[left.cheapest_model] ||
                          left.cheapest_model}
                      </td>
                      <td className="px-5 py-3 text-emerald-300">
                        {MODEL_LABELS[right.cheapest_model] ||
                          right.cheapest_model}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Comparison Charts */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="cw-card p-5">
                  <h3 className="mb-4 text-sm font-semibold text-white">
                    Monthly Cost by Cloud Model
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costComparisonData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
                        <XAxis
                          dataKey="model"
                          stroke="#94a3b8"
                          fontSize={10}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={11}
                          tickFormatter={(v) => formatCurrency(v, symbol, 0)}
                        />
                        <Tooltip
                          content={
                            <ChartTooltip
                              formatter={(v) => formatCurrency(v, symbol)}
                            />
                          }
                        />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                        <Bar
                          dataKey={left.name}
                          fill="#7c3aed"
                          radius={[5, 5, 0, 0]}
                        />
                        <Bar
                          dataKey={right.name}
                          fill="#06b6d4"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cw-card p-5">
                  <h3 className="mb-4 text-sm font-semibold text-white">
                    24-Hour Traffic Curve Overlay
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trafficOverlayData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
                        <XAxis
                          dataKey="label"
                          stroke="#94a3b8"
                          fontSize={10}
                          interval={2}
                        />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip content={<ChartTooltip />} />
                        <Legend wrapperStyle={{ fontSize: "11px" }} />
                        <Line
                          type="monotone"
                          dataKey={left.name}
                          stroke="#a855f7"
                          strokeWidth={2.5}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey={right.name}
                          stroke="#06b6d4"
                          strokeWidth={2.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
