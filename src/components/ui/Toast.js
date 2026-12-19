"use client";

import { CheckCircle2, XCircle, X } from "lucide-react";

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div className="fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-[#2d3b66] bg-[#0f1629] px-4 py-3 shadow-2xl shadow-black/60">
      {isError ? (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
      )}
      <div className="text-xs leading-relaxed text-slate-200">{toast.message}</div>
      <button
        onClick={onClose}
        className="ml-2 text-slate-500 transition hover:text-slate-200"
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
