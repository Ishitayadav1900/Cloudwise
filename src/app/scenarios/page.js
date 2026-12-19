"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  GitCompareArrows,
  Database,
  Plus,
} from "lucide-react";
import { DeploymentBadge, ServiceBadge } from "@/components/ui/Badges";
import Toast from "@/components/ui/Toast";
import {
  formatCurrency,
  formatDate,
  formatGb,
  formatNumber,
  MODEL_LABELS,
} from "@/lib/formatters";

export default function ScenariosPage() {
  const [data, setData] = useState({
    databaseConfigured: false,
    scenarios: [],
    message: "",
  });
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadScenarios = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/scenarios");
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to load scenarios.", "error");
      } else {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScenarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopy = async (scenario) => {
    const url = `${window.location.origin}/share/${scenario.share_code}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(scenario.id);
    showToast(`Copied share link for "${scenario.name}"`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (scenario) => {
    setDeletingId(scenario.id);
    try {
      const res = await fetch(`/api/scenarios/${scenario.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        showToast(json.error || "Delete failed.", "error");
        return;
      }
      setData((prev) => ({
        ...prev,
        scenarios: prev.scenarios.filter((s) => s.id !== scenario.id),
      }));
      showToast(`Deleted "${scenario.name}"`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Saved Scenarios
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage workloads stored in Neon PostgreSQL, copy shareable URLs, or
            jump to side-by-side comparison.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/compare"
            className="cw-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm"
          >
            <GitCompareArrows className="h-4 w-4" />
            Compare
          </Link>
          <Link
            href="/advisor"
            className="cw-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            New Scenario
          </Link>
        </div>
      </div>

      {!loading && data.storageMode === "local-dev" && (
        <div className="cw-card flex items-start gap-3 border-indigo-500/35 bg-indigo-500/10 p-4 text-xs text-indigo-100">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
          <div>
            <p className="font-semibold text-white">
              Using Separated Local Dev Storage
            </p>
            <p className="mt-0.5 leading-relaxed text-indigo-100/80">
              Scenarios save locally right now so nothing blocks your testing.
              When you get your free Neon{" "}
              <code className="font-mono">DATABASE_URL</code>, add it to{" "}
              <code className="font-mono">.env.local</code> and run{" "}
              <code className="font-mono">db/schema.sql</code> to switch to
              stateless Neon PostgreSQL automatically.
            </p>
          </div>
        </div>
      )}

      {!loading && data.storageMode === "unconfigured" && (
        <div className="cw-card flex items-start gap-3 border-amber-500/35 bg-amber-500/10 p-5 text-xs text-amber-100">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-white">
              Neon PostgreSQL Not Connected Yet
            </p>
            <p className="mt-1 leading-relaxed text-amber-100/80">
              Set <code className="font-mono">DATABASE_URL</code> in your
              environment variables and run{" "}
              <code className="font-mono">db/schema.sql</code>.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="cw-card p-10 text-center text-sm text-slate-400">
          Loading saved scenarios...
        </div>
      ) : data.scenarios.length === 0 ? (
        <div className="cw-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <BookmarkCheck className="mb-3 h-10 w-10 text-purple-400/70" />
          <h2 className="text-base font-semibold text-white">
            No saved scenarios yet
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Run a workload evaluation on the Advisor page and save it to view
            persistent records, generate shareable URLs, and compare options
            side by side.
          </p>
          <Link
            href="/advisor"
            className="cw-btn-primary mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs"
          >
            Go to Advisor
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.scenarios.map((s) => {
            const symbol = s.estimate_result?.costs?.currencySymbol || "";
            return (
              <div
                key={s.id}
                className="cw-card flex flex-col justify-between p-5 transition hover:border-purple-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {s.name}
                      </h3>
                      {s.description && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {s.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      {formatDate(s.created_at)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <ServiceBadge model={s.recommended_service} />
                    <DeploymentBadge model={s.recommended_deployment} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#090e1f] p-3 text-xs ring-1 ring-[#243054]">
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">
                        Users
                      </div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-200">
                        {formatNumber(s.inputs?.users)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">
                        Storage
                      </div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-200">
                        {formatGb(s.inputs?.storageGb)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">
                        Data-Out
                      </div>
                      <div className="mt-0.5 font-mono font-semibold text-slate-200">
                        {formatGb(s.inputs?.dataOutGb)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Lowest:{" "}
                      <span className="font-medium text-slate-200">
                        {MODEL_LABELS[s.cheapest_model] || s.cheapest_model}
                      </span>
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-300">
                      {formatCurrency(s.cheapest_monthly_cost, symbol)} / mo
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#243054] pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(s)}
                      className="cw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      {copiedId === s.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === s.id ? "Copied" : "Copy Link"}
                    </button>
                    <Link
                      href={`/share/${s.share_code}`}
                      className="cw-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
