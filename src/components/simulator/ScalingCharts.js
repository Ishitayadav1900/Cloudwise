"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Line,
  ComposedChart,
} from "recharts";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  Clock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import ChartTooltip from "@/components/ui/ChartTooltip";

export default function ScalingCharts({ scaling, trafficUnit = "req/s" }) {
  const [viewMode, setViewMode] = useState("iaas"); // "iaas" | "paas"

  if (!scaling) return null;

  const activeSim =
    viewMode === "paas" && scaling.paas
      ? scaling.paas
      : scaling.iaas || scaling;

  const { hourly, events, summary, parameters, slaBreaches = [] } = activeSim;
  const unitLabel = parameters?.trafficUnit || trafficUnit || "req/s";
  const hasBreaches = (summary?.slaBreachCount || 0) > 0;

  return (
    <div className="space-y-5">
      {/* Model Switcher (IaaS vs PaaS scaling behavior) */}
      {scaling.iaas && scaling.paas && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-[#243054] bg-[#090e1f] p-1">
            <button
              type="button"
              onClick={() => setViewMode("iaas")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "iaas"
                  ? "bg-purple-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {scaling.iaas.label} ({scaling.iaas.parameters.capacityRps} req/s)
            </button>
            <button
              type="button"
              onClick={() => setViewMode("paas")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "paas"
                  ? "bg-cyan-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              PaaS (150 req/s • +1/hr step)
            </button>
          </div>

          <span className="text-xs text-slate-400">
            Rule: ceil(req/s ÷ ({parameters.capacityRps} × 0.70)) •{" "}
            {parameters.scaleUpDelayHours}h scale-up delay
          </span>
        </div>
      )}

      {/* SLA Breach Alert Banner */}
      {hasBreaches ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-rose-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-rose-200">
              SLA Breach Detected: {summary.slaBreachCount} hour(s) exceeded
              serving capacity
            </p>
            <p className="mt-0.5 text-rose-100/80">
              Due to the 1-hour scale-up delay
              {parameters.scaleStep
                ? " and PaaS's 1-instance-per-hour scaling limit"
                : ""}
              , {summary.totalUnservedRps} cumulative req/s exceeded 100% hard
              capacity before new instances came online. Red bars below mark
              breach hours.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            <strong>Zero SLA Breaches:</strong> Serving capacity handled 100% of
            incoming traffic across all 24 hours.
          </span>
        </div>
      )}

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="cw-card p-4">
            <div className="text-xs text-slate-400">Serving Min / Max</div>
            <div className="mt-1 font-mono text-xl font-bold text-white">
              {summary.minInstances} / {summary.maxInstances}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Peak required: {summary.peakRequiredInstances}
            </div>
          </div>
          <div className="cw-card p-4">
            <div className="text-xs text-slate-400">Average Utilization</div>
            <div className="mt-1 font-mono text-xl font-bold text-purple-300">
              {summary.avgUtilization}%
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Target: {parameters.targetUtilization}%
            </div>
          </div>
          <div className="cw-card p-4">
            <div className="text-xs text-slate-400">24h / Monthly Hours</div>
            <div className="mt-1 font-mono text-xl font-bold text-cyan-300">
              {summary.totalInstanceHours24h}h
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {summary.monthlyInstanceHours} inst-hrs / 30d
            </div>
          </div>
          <div className="cw-card p-4">
            <div className="text-xs text-slate-400">Scaling Events</div>
            <div className="mt-1 flex items-center gap-3 font-mono text-xl font-bold">
              <span className="text-amber-300">↑{summary.scaleOutCount}</span>
              <span className="text-emerald-300">↓{summary.scaleInCount}</span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {parameters.scaleStep
                ? "PaaS step: ±1/hr"
                : "IaaS: direct jump"}
            </div>
          </div>
          <div className="cw-card p-4">
            <div className="text-xs text-slate-400">SLA Breach Hours</div>
            <div
              className={`mt-1 font-mono text-xl font-bold ${
                hasBreaches ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {summary.slaBreachCount} / 24
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              &gt;70% target: {summary.targetExceededHours}h
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Traffic vs Serving Capacity Chart */}
        <div className="cw-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Traffic vs Hard Capacity (24h)
            </h3>
            <p className="text-xs text-slate-400">
              Red breach occurs when traffic ({unitLabel}) exceeds serving
              capacity
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourly}>
                <defs>
                  <linearGradient id="trafficGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
                <XAxis
                  dataKey="label"
                  stroke="#94a3b8"
                  fontSize={10}
                  interval={2}
                />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  content={
                    <ChartTooltip formatter={(v) => `${v} ${unitLabel}`} />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="traffic"
                  name="Incoming Traffic"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#trafficGrad)"
                />
                <Line
                  type="stepAfter"
                  dataKey="capacity"
                  name="Serving Capacity"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Instances Bar Chart (Red = SLA Breach) */}
        <div className="cw-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Active Serving Instances (24h)
            </h3>
            <p className="text-xs text-slate-400">
              Purple = healthy • Amber = &gt;70% target • Red = SLA breach
              (&gt;100%)
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
                <XAxis
                  dataKey="label"
                  stroke="#94a3b8"
                  fontSize={10}
                  interval={2}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <Tooltip
                  content={
                    <ChartTooltip
                      formatter={(v, name) =>
                        name === "Required"
                          ? `${v} required`
                          : `${v} serving`
                      }
                    />
                  }
                />
                <Bar
                  dataKey="servingInstances"
                  name="Serving"
                  radius={[5, 5, 0, 0]}
                >
                  {hourly.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={
                        entry.slaBreach
                          ? "#f43f5e"
                          : entry.targetExceeded
                            ? "#f59e0b"
                            : "#7c3aed"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SLA Breach Log */}
      {slaBreaches.length > 0 && (
        <div className="cw-card border-rose-500/35 p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <h3 className="text-sm font-semibold text-rose-200">
              SLA Breach Details ({slaBreaches.length} hour
              {slaBreaches.length > 1 ? "s" : ""})
            </h3>
          </div>
          <div className="space-y-2">
            {slaBreaches.map((b) => (
              <div
                key={b.hour}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-bold text-rose-200">
                    {b.label}
                  </span>
                  <span className="rounded bg-rose-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-100">
                    {b.utilizationPct}% util • +{b.unservedRps} unserved req/s
                  </span>
                </div>
                <span className="text-rose-100/80">{b.cause}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scaling Events Log */}
      <div className="cw-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-white">
            Scaling Activity Log ({activeSim.label})
          </h3>
        </div>

        {events.length === 0 ? (
          <p className="text-xs text-slate-400">
            Instance count remained steady at {summary.minInstances} for all 24
            hours.
          </p>
        ) : (
          <div className="space-y-2">
            {events.map((ev, i) => {
              const isOut = ev.type === "scale_out";
              return (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#243054] bg-[#090e1f] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isOut ? (
                      <ArrowUpCircle className="h-4 w-4 text-amber-400" />
                    ) : (
                      <ArrowDownCircle className="h-4 w-4 text-emerald-400" />
                    )}
                    <span className="font-mono font-semibold text-slate-200">
                      {ev.label} → live {ev.activeFrom}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        isOut
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {ev.from} → {ev.to}
                    </span>
                  </div>
                  <span className="text-slate-400">{ev.reason}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
