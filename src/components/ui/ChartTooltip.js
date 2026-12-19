"use client";

export default function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#2d3b66] bg-[#090e1f]/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      {label !== undefined && label !== null && (
        <div className="mb-1.5 font-semibold text-slate-200">{label}</div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.fill || "#7c3aed" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-slate-100">
              {formatter ? formatter(entry.value, entry.name) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
