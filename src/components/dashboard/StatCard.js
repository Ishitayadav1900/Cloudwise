"use client";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "purple",
}) {
  const accentStyles = {
    purple: "from-purple-500/20 to-indigo-500/10 text-purple-300 ring-purple-500/30",
    indigo: "from-indigo-500/20 to-blue-500/10 text-indigo-300 ring-indigo-500/30",
    cyan: "from-cyan-500/20 to-sky-500/10 text-cyan-300 ring-cyan-500/30",
    emerald: "from-emerald-500/20 to-teal-500/10 text-emerald-300 ring-emerald-500/30",
    amber: "from-amber-500/20 to-orange-500/10 text-amber-300 ring-amber-500/30",
  };

  return (
    <div className="cw-card p-5 transition hover:border-purple-500/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ${
              accentStyles[accent] || accentStyles.purple
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
