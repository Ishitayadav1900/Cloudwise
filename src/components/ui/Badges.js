"use client";

export function ServiceBadge({ model }) {
  const styles = {
    IaaS: "bg-purple-500/15 text-purple-300 ring-purple-500/30",
    PaaS: "bg-cyan-500/15 text-cyan-300 ring-cyan-500/30",
    SaaS: "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
        styles[model] || "bg-slate-500/15 text-slate-300 ring-slate-500/30"
      }`}
    >
      {model || "—"}
    </span>
  );
}

export function DeploymentBadge({ model }) {
  const styles = {
    "Public Cloud": "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    "Private Cloud": "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    "Hybrid Cloud": "bg-violet-500/15 text-violet-300 ring-violet-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
        styles[model] || "bg-slate-500/15 text-slate-300 ring-slate-500/30"
      }`}
    >
      {model || "—"}
    </span>
  );
}
