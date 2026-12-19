"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

/**
 * Honest indicator shown when the official ABES Cloud rate card values have
 * not yet been filled into src/config/rateCard.js. Zero fake pricing is shown.
 */
export default function RateCardBanner({ missingFields = [] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-amber-100">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-amber-200">
              Official ABES Cloud Rate Card Pending
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-100/80">
              No pricing values have been invented. Recommendation rules and
              traffic charts work right away; monthly cost figures and
              auto-scaling instance counts will activate automatically once you
              add your official ABES Cloud values to{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                src/config/rateCard.js
              </code>
              .
            </p>
          </div>
        </div>

        {missingFields.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/30 bg-black/20 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-black/35"
          >
            <span>{missingFields.length} fields needed</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {expanded && missingFields.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-amber-500/20 pt-3 sm:grid-cols-2 lg:grid-cols-3">
          {missingFields.map((field) => (
            <div
              key={field}
              className="rounded-md bg-black/25 px-2.5 py-1 font-mono text-[11px] text-amber-200/90"
            >
              {field}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
