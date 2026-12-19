"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  SlidersHorizontal,
  Activity,
  BookmarkCheck,
  GitCompareArrows,
  BookOpen,
  Cloud,
  Menu,
  X,
  Database,
  FileSpreadsheet,
  ArrowUpRight,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/advisor", label: "Model & Cost Advisor", icon: SlidersHorizontal },
  { href: "/simulator", label: "Auto-Scaling Sim", icon: Activity },
  { href: "/scenarios", label: "Saved Scenarios", icon: BookmarkCheck },
  { href: "/compare", label: "Compare Scenarios", icon: GitCompareArrows },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [status, setStatus] = useState({
    rateCardConfigured: null,
    databaseConfigured: null,
    storageMode: null,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setStatus({
          rateCardConfigured: Boolean(data?.rateCard?.configured),
          databaseConfigured: Boolean(data?.databaseConfigured),
          storageMode: data?.storageMode || "unconfigured",
        });
      })
      .catch(() => {
        // Ignore transient status badge error
      });
    return () => {
      active = false;
    };
  }, []);

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="mb-8 flex items-center gap-3 px-2"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-500 shadow-lg shadow-purple-900/40">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-white">
              Cloud<span className="text-purple-400">Wise</span>
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Service &amp; Cost Advisor
            </div>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-purple-600/25 to-indigo-600/15 text-white ring-1 ring-purple-500/40"
                    : "text-slate-400 hover:bg-[#161f38] hover:text-slate-100"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-purple-400" : "text-slate-400"}`}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* API Status quick links */}
        <div className="mt-8 px-2">
          <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Endpoints
          </div>
          <div className="space-y-1.5 text-xs">
            <a
              href="/health"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg bg-[#090e1f] px-3 py-2 text-slate-300 ring-1 ring-[#243054] transition hover:ring-purple-500/40"
            >
              <span className="font-mono">GET /health</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
            </a>
            <div className="rounded-lg bg-[#090e1f] px-3 py-2 font-mono text-slate-400 ring-1 ring-[#243054]">
              POST /api/estimate
            </div>
          </div>
        </div>
      </div>

      {/* System Status Footer */}
      <div className="space-y-2 rounded-xl border border-[#243054] bg-[#090e1f]/90 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-400">
            <FileSpreadsheet className="h-3.5 w-3.5 text-purple-400" />
            Rate Card
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              status.rateCardConfigured
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status.rateCardConfigured ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {status.rateCardConfigured === null
              ? "Checking"
              : status.rateCardConfigured
                ? "Loaded"
                : "Pending"}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Database className="h-3.5 w-3.5 text-indigo-400" />
            Storage
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              status.storageMode === "neon"
                ? "bg-emerald-500/15 text-emerald-300"
                : status.storageMode === "local-dev"
                  ? "bg-indigo-500/15 text-indigo-300"
                  : "bg-slate-500/20 text-slate-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status.storageMode === "neon"
                  ? "bg-emerald-400"
                  : status.storageMode === "local-dev"
                    ? "bg-indigo-400"
                    : "bg-slate-400"
              }`}
            />
            {status.storageMode === null
              ? "Checking"
              : status.storageMode === "neon"
                ? "Neon DB"
                : status.storageMode === "local-dev"
                  ? "Local Dev"
                  : "Not Set"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="cloudwise-bg flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-[#243054] bg-[#090e1f]/90 backdrop-blur-md lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#243054] bg-[#090e1f]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#161f38] hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#243054]/80 bg-[#070b19]/80 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#243054] bg-[#0f1629] p-2 text-slate-300 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium tracking-wide text-slate-400 uppercase">
              ABES Cloud Hackathon Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/advisor"
              className="cw-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>New Estimate</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-[#243054]/60 px-6 py-4 text-center text-xs text-slate-500">
          CloudWise – Cloud Service Model &amp; Cost Advisor • Built with Next.js,
          Tailwind CSS, Recharts &amp; Neon PostgreSQL
        </footer>
      </div>
    </div>
  );
}
