"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { Award, AlertTriangle, CheckCircle2 } from "lucide-react";
import ChartTooltip from "@/components/ui/ChartTooltip";
import { formatCurrency, MODEL_COLORS } from "@/lib/formatters";

const MODEL_ORDER = [
  "onDemandIaas",
  "reservedIaas",
  "paas",
  "saas",
  "onPremise",
];

const BREAKDOWN_LABELS = {
  compute: "Compute",
  storage: "Storage (₹2/GB)",
  dataOut: "Data-Out (₹5/GB)",
  subscription: "Subscription (₹150/user)",
  amortizedHardware: "Amortized Hardware",
  powerAndMaintenance: "Power & Maintenance",
};

export default function CostComparison({ costs }) {
  if (!costs || !costs.configured) return null;

  const symbol = costs.currencySymbol || "₹";
  const chartData = MODEL_ORDER.map((key) => ({
    key,
    name: costs.models[key].shortLabel || costs.models[key].label,
    total: costs.models[key].total,
    fill: MODEL_COLORS[key] || "#7c3aed",
  }));

  return (
    <div className="cw-card space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Monthly Cost Calculator (30 Days = {costs.hoursPerMonth} Hours)
          </h3>
          <p className="text-xs text-slate-400">
            Exact ABES Cloud official rate card • Selected tier:{" "}
            <span className="font-semibold text-purple-300">
              {costs.selectedIaasLabel}
            </span>{" "}
            ({costs.monthlyInstanceHours} billed instance-hours/mo)
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
          <Award className="h-4 w-4" />
          Lowest: {costs.cheapestLabel} (
          {formatCurrency(costs.cheapestMonthlyCost, symbol)}/mo)
        </div>
      </div>

      {/* Bar Chart */}
      <div className="h-72 rounded-xl border border-[#243054] bg-[#090e1f]/70 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barSize={46}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
            <YAxis
              stroke="#94a3b8"
              fontSize={11}
              tickFormatter={(v) => formatCurrency(v, symbol, 0)}
            />
            <Tooltip
              content={
                <ChartTooltip
                  formatter={(v) => `${formatCurrency(v, symbol)} / mo`}
                />
              }
            />
            <Bar dataKey="total" name="Monthly Cost" radius={[8, 8, 0, 0]}>
              {chartData.map((entry) => (
                <Cell key={entry.key} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Itemized Comparison Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {MODEL_ORDER.map((key) => {
          const model = costs.models[key];
          const isCheapest = key === costs.cheapestModel;
          const diff = model.total - costs.cheapestMonthlyCost;
          const hasBreach = (model.slaBreachCount || 0) > 0;

          return (
            <div
              key={key}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                isCheapest
                  ? "border-emerald-500/50 bg-emerald-500/10"
                  : "border-[#243054] bg-[#090e1f]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {model.label}
                  </span>
                  {isCheapest && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      BEST
                    </span>
                  )}
                </div>

                <div className="mt-2 font-mono text-lg font-bold text-white">
                  {formatCurrency(model.total, symbol)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isCheapest
                    ? "Lowest monthly cost"
                    : `+${formatCurrency(diff, symbol)} vs lowest`}
                </div>

                {/* SLA Status Badge */}
                <div className="mt-2.5">
                  {hasBreach ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300 ring-1 ring-rose-500/30">
                      <AlertTriangle className="h-3 w-3" />
                      {model.slaBreachCount} SLA breach hr
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />0 SLA breaches
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5 border-t border-[#243054] pt-3 text-[11px]">
                  {Object.entries(model.breakdown || {}).map(([bKey, bVal]) => (
                    <div
                      key={bKey}
                      className="flex items-center justify-between gap-2 text-slate-400"
                    >
                      <span className="truncate">
                        {BREAKDOWN_LABELS[bKey] || bKey}
                      </span>
                      <span className="font-mono text-slate-200">
                        {formatCurrency(bVal, symbol)}
                      </span>
                    </div>
                  ))}
                  {model.serversNeeded && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-amber-300">
                      <span>Servers Needed</span>
                      <span className="font-mono font-semibold">
                        {model.serversNeeded}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {model.formula && (
                <div className="mt-3 rounded-lg bg-black/25 px-2 py-1.5 font-mono text-[10px] leading-relaxed text-slate-400">
                  {model.formula}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* All 3 IaaS Tiers Quick Comparison */}
      {Array.isArray(costs.iaasTierComparison) &&
        costs.iaasTierComparison.length > 0 && (
          <div className="rounded-xl border border-[#243054] bg-[#090e1f]/70 p-4">
            <h4 className="mb-3 text-xs font-semibold tracking-wider text-purple-300 uppercase">
              IaaS Tier Comparison (Small vs Medium vs Large)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 uppercase">
                  <tr className="border-b border-[#243054]">
                    <th className="py-2 pr-4">Tier</th>
                    <th className="px-3 py-2">Rate</th>
                    <th className="px-3 py-2">Capacity</th>
                    <th className="px-3 py-2">On-Demand Total</th>
                    <th className="px-3 py-2">Reserved Total (40% off)</th>
                    <th className="px-3 py-2">Peak Inst</th>
                    <th className="py-2 pl-3">SLA Breach Hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#243054]/60">
                  {costs.iaasTierComparison.map((row) => (
                    <tr
                      key={row.tier}
                      className={
                        row.tier === costs.selectedIaasTier
                          ? "bg-purple-500/10"
                          : ""
                      }
                    >
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {row.label}
                        {row.tier === costs.selectedIaasTier && (
                          <span className="ml-2 rounded bg-purple-500/25 px-1.5 py-0.5 text-[10px] text-purple-200">
                            Selected
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-300">
                        {symbol}
                        {row.hourlyRate}/hr
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-300">
                        {row.capacityRps} req/s
                      </td>
                      <td className="px-3 py-2.5 font-mono text-white">
                        {formatCurrency(row.onDemandTotal, symbol)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-indigo-300">
                        {formatCurrency(row.reservedTotal, symbol)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-300">
                        {row.peakRequiredInstances}
                      </td>
                      <td className="py-2.5 pl-3 font-mono">
                        {row.slaBreachCount > 0 ? (
                          <span className="text-rose-300">
                            {row.slaBreachCount} hr
                          </span>
                        ) : (
                          <span className="text-emerald-300">0 hr</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>
  );
}
