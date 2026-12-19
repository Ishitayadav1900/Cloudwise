"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { DEFAULT_WORKLOAD } from "@/components/advisor/WorkloadForm";
import ScalingCharts from "@/components/simulator/ScalingCharts";
import RateCardBanner from "@/components/ui/RateCardBanner";

const PATTERNS = {
  campus: {
    label: "Campus Day Curve",
    data: [
      12, 10, 8, 6, 8, 18, 35, 65, 110, 150, 175, 165, 120, 150, 180, 170, 140,
      105, 75, 55, 40, 28, 20, 14,
    ],
  },
  exam: {
    label: "Exam Registration Spike",
    data: [
      20, 16, 14, 14, 18, 32, 55, 105, 240, 320, 290, 210, 130, 260, 330, 275,
      175, 110, 75, 55, 42, 32, 26, 20,
    ],
  },
  flat: {
    label: "Constant Load",
    data: Array(24).fill(100),
  },
};

export default function SimulatorPage() {
  const [config, setConfig] = useState(null);
  const [traffic, setTraffic] = useState([...DEFAULT_WORKLOAD.traffic24h]);
  const [iaasTier, setIaasTier] = useState("small");
  const [scaling, setScaling] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async (trafficData = traffic, tierKey = iaasTier) => {
    setLoading(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...DEFAULT_WORKLOAD,
          iaasTier: tierKey,
          traffic24h: trafficData,
        }),
      });
      const data = await res.json();
      if (res.ok) setScaling(data.scaling);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {});
    runSimulation(traffic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHourChange = (hour, val) => {
    const next = [...traffic];
    next[hour] = Math.max(0, Number(val) || 0);
    setTraffic(next);
  };

  const applyPattern = (key) => {
    const next = [...PATTERNS[key].data];
    setTraffic(next);
    runSimulation(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          24-Hour Auto-Scaling Simulator
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect how hourly traffic fluctuations drive instance provisioning,
          utilization, and scale events.
        </p>
      </div>

      {config && !config.rateCard?.configured && (
        <RateCardBanner missingFields={config.rateCard?.missingFields || []} />
      )}

      {/* Traffic Editor Card */}
      <div className="cw-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Hourly Traffic Controls (00:00 – 23:00)
            </h2>
            <p className="text-xs text-slate-400">
              Load a traffic shape or tweak individual hours, then re-simulate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(PATTERNS).map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPattern(key)}
                className="cw-btn-secondary px-3 py-1.5 text-xs"
              >
                {p.label}
              </button>
            ))}
            <select
              value={iaasTier}
              onChange={(e) => {
                setIaasTier(e.target.value);
                runSimulation(traffic, e.target.value);
              }}
              className="cw-input px-2.5 py-1.5 text-xs"
              aria-label="IaaS Tier"
            >
              <option value="small">IaaS Small (100 req/s)</option>
              <option value="medium">IaaS Medium (200 req/s)</option>
              <option value="large">IaaS Large (400 req/s)</option>
            </select>
            <button
              type="button"
              onClick={() => runSimulation(traffic, iaasTier)}
              disabled={loading}
              className="cw-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Simulate
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
          {traffic.map((val, hour) => (
            <div key={hour} className="flex flex-col">
              <label className="mb-1 text-center font-mono text-[10px] text-slate-400">
                {String(hour).padStart(2, "0")}h
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={val}
                onChange={(e) => handleHourChange(hour, e.target.value)}
                className="cw-input px-1.5 py-1.5 text-center font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <ScalingCharts
        scaling={scaling}
        trafficUnit={config?.rateCard?.trafficUnit}
      />
    </div>
  );
}
