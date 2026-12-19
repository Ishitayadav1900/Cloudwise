"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import ChartTooltip from "@/components/ui/ChartTooltip";

const SERVICE_COLORS = {
  IaaS: "#7c3aed",
  PaaS: "#06b6d4",
  SaaS: "#a855f7",
};

const DEPLOYMENT_COLORS = {
  "Public Cloud": "#10b981",
  "Private Cloud": "#f59e0b",
  "Hybrid Cloud": "#6366f1",
};

export default function OverviewCharts({ stats }) {
  const serviceData = Object.entries(stats?.byServiceModel || {}).map(
    ([name, count]) => ({
      name,
      count,
      fill: SERVICE_COLORS[name] || "#7c3aed",
    })
  );

  const deploymentData = Object.entries(stats?.byDeploymentModel || {}).map(
    ([name, count]) => ({
      name,
      value: count,
      fill: DEPLOYMENT_COLORS[name] || "#6366f1",
    })
  );

  const hasData = (stats?.totalScenarios || 0) > 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Service Model Distribution */}
      <div className="cw-card p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">
            Service Model Distribution
          </h3>
          <p className="text-xs text-slate-400">
            Saved scenarios grouped by recommended service model
          </p>
        </div>

        {hasData ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceData} barSize={42}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e294a" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis
                  allowDecimals={false}
                  stroke="#94a3b8"
                  fontSize={12}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Scenarios" radius={[8, 8, 0, 0]}>
                  {serviceData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#243054] text-center text-xs text-slate-400">
            Save scenarios from the Advisor page to populate service model usage
            statistics.
          </div>
        )}
      </div>

      {/* Deployment Model Breakdown */}
      <div className="cw-card p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">
            Deployment Model Mix
          </h3>
          <p className="text-xs text-slate-400">
            Public, Private, and Hybrid Cloud recommendations
          </p>
        </div>

        {hasData ? (
          <div className="flex h-64 flex-col items-center justify-center sm:flex-row">
            <div className="h-56 w-full sm:w-3/5">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deploymentData.filter((d) => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {deploymentData
                      .filter((d) => d.value > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-2 text-xs sm:mt-0 sm:w-2/5">
              {deploymentData.map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#090e1f] px-3 py-2 ring-1 ring-[#243054]"
                >
                  <span className="flex items-center gap-2 text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.fill }}
                    />
                    {entry.name}
                  </span>
                  <span className="font-mono font-semibold text-white">
                    {entry.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#243054] text-center text-xs text-slate-400">
            Deployment distribution will appear once scenarios are stored in
            Neon PostgreSQL.
          </div>
        )}
      </div>
    </div>
  );
}
