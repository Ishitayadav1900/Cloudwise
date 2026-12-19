"use client";

import Link from "next/link";
import {
  BookOpen,
  Calculator,
  Scale,
  AlertTriangle,
  ShieldCheck,
  TerminalSquare,
  ArrowRight,
  Cpu,
} from "lucide-react";
import { RATE_CARD, IAAS_TIER_ORDER } from "@/config/rateCard";
import { formatCurrency } from "@/lib/formatters";

const SERVICE_RULES = [
  {
    id: "R1",
    title: "OS-Level Control Requirement",
    condition: "osLevelControl === true",
    outcome: "Forces IaaS (+5 pts hard override)",
    elseOutcome: "PaaS +3 pts, SaaS +2 pts",
    explanation:
      "If your workload requires root SSH access, custom kernel tuning, or custom OS packages, only Infrastructure as a Service (IaaS) can satisfy it.",
  },
  {
    id: "R2",
    title: "Campus Data Residency",
    condition: "campusDataRequired === true",
    outcome: "IaaS +2 pts (restricts multi-tenant SaaS)",
    elseOutcome: "SaaS +2 pts, PaaS +1 pt",
    explanation:
      "Sensitive campus/student records that must stay inside campus-managed infrastructure favor isolated Private or Hybrid setups over public multi-tenant SaaS.",
  },
  {
    id: "R3",
    title: "Traffic Burstiness (Peak / Average Ratio)",
    condition: "peakTraffic / avgTraffic >= 1.75",
    outcome: "PaaS +2 pts (elastic hourly billing)",
    elseOutcome: "IaaS +2 pts (predictable Reserved IaaS fit)",
    explanation:
      "Bursty workloads benefit from paying only for scaled-up hours. Steady workloads waste less capacity and benefit heavily from Reserved IaaS (40% off over 720 hours).",
  },
  {
    id: "R4",
    title: "SLA Breach Sensitivity (1-Hour Delay)",
    condition: "slaBreachCount > 0 during simulation",
    outcome: "Favors fewer breaches (or SaaS unlimited capacity if residency allows)",
    elseOutcome: "No penalty applied",
    explanation:
      "Because new instances take 1 hour to go live (and PaaS scales only 1 instance per hour), sudden spikes can temporarily exceed 100% serving capacity.",
  },
  {
    id: "R5",
    title: "Lowest Monthly Cost Bonus",
    condition: "Lowest total among IaaS / PaaS / SaaS",
    outcome: "Winning cloud service model gets +2 pts",
    elseOutcome: "—",
    explanation:
      "After computing exact 30-day (720h) monthly bills including storage (₹2/GB/mo) and egress (₹5/GB), the most cost-effective cloud option receives a tie-breaking boost.",
  },
];

const DEPLOYMENT_RULES = [
  {
    id: "D1",
    condition: "campusDataRequired = true AND osLevelControl = true",
    model: "Private Cloud",
    reason:
      "Dedicated single-tenant infrastructure keeps sensitive campus records local while giving full OS-level administrative control.",
  },
  {
    id: "D2",
    condition: "campusDataRequired = true AND osLevelControl = false",
    model: "Hybrid Cloud",
    reason:
      "Core campus records stay protected in local storage while stateless/web tiers leverage managed elasticity.",
  },
  {
    id: "D3",
    condition: "campusDataRequired = false",
    model: "Public Cloud",
    reason:
      "No data residency restriction applies — Public Cloud delivers full elasticity with zero upfront hardware CapEx.",
  },
];

export default function HowWeDecidePage() {
  const { meta, pricing, autoScaling } = RATE_CARD;
  const symbol = meta.currencySymbol;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300 ring-1 ring-purple-500/30">
            <BookOpen className="h-3 w-3" />
            Transparent Methodology
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            How We Decide
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Every official ABES Cloud rate, scaling formula, SLA breach rule,
            and recommendation criterion used by CloudWise — with zero black boxes.
          </p>
        </div>
        <Link
          href="/advisor"
          className="cw-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
        >
          Try the Advisor
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Official Rate Card Table */}
      <div className="cw-card overflow-hidden p-6">
        <div className="mb-4 flex items-center gap-2">
          <Calculator className="h-4 w-4 text-purple-400" />
          <h2 className="text-base font-semibold text-white">
            Official ABES Cloud Rate Card ({meta.daysPerMonth}-Day Month ={" "}
            {meta.hoursPerMonth} Hours)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090e1f] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Option</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Billing &amp; Scaling Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243054]/70">
              {IAAS_TIER_ORDER.map((k) => {
                const t = pricing.iaasTiers[k];
                return (
                  <tr key={k}>
                    <td className="px-4 py-3 font-semibold text-white">
                      {t.label}
                    </td>
                    <td className="px-4 py-3 font-mono text-purple-300">
                      {symbol}
                      {t.hourlyRate}/hour
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200">
                      {t.capacityRps} req/s
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      Pay per active instance-hour; scales with 1h delay
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="px-4 py-3 font-semibold text-white">
                  Reserved IaaS
                </td>
                <td className="px-4 py-3 font-mono text-indigo-300">
                  {pricing.reservedIaas.discountPercent}% discount
                </td>
                <td className="px-4 py-3 text-slate-200">
                  Same as On-Demand IaaS
                </td>
                <td className="px-4 py-3 text-slate-400">
                  Charged for all {pricing.reservedIaas.billingHoursPerMonth}{" "}
                  hours/month (covers peak required instances)
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-white">PaaS</td>
                <td className="px-4 py-3 font-mono text-cyan-300">
                  {symbol}
                  {pricing.paas.hourlyRate}/hour per instance
                </td>
                <td className="px-4 py-3 font-mono text-slate-200">
                  {pricing.paas.capacityRps} req/s
                </td>
                <td className="px-4 py-3 text-slate-400">
                  Scales {pricing.paas.scaleStep} instance at a time with 1h
                  delay
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-white">SaaS</td>
                <td className="px-4 py-3 font-mono text-violet-300">
                  {symbol}
                  {pricing.saas.perUserMonth}/user/month
                </td>
                <td className="px-4 py-3 text-emerald-300">Unlimited</td>
                <td className="px-4 py-3 text-slate-400">
                  No scaling delay or capacity SLA breaches
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-white">
                  On-Premise
                </td>
                <td className="px-4 py-3 font-mono text-amber-300">
                  {formatCurrency(pricing.onPremise.oneTimeCost, symbol, 0)} /{" "}
                  {pricing.onPremise.amortizationMonths} mo + {symbol}
                  {pricing.onPremise.powerAndMaintenanceMonth}/mo
                </td>
                <td className="px-4 py-3 font-mono text-slate-200">
                  {pricing.onPremise.capacityRps} req/s per server
                </td>
                <td className="px-4 py-3 text-slate-400">
                  Amortized CapEx (
                  {formatCurrency(
                    pricing.onPremise.oneTimeCost /
                      pricing.onPremise.amortizationMonths,
                    symbol
                  )}
                  /mo) + power &amp; maintenance per server
                </td>
              </tr>
              <tr className="bg-[#090e1f]/50">
                <td className="px-4 py-3 font-semibold text-slate-200">
                  Storage
                </td>
                <td className="px-4 py-3 font-mono text-emerald-300">
                  {symbol}
                  {pricing.storagePerGbMonth}/GB/month
                </td>
                <td className="px-4 py-3 text-slate-400" colSpan={2}>
                  Applied consistently across options
                </td>
              </tr>
              <tr className="bg-[#090e1f]/50">
                <td className="px-4 py-3 font-semibold text-slate-200">
                  Data Transfer Out
                </td>
                <td className="px-4 py-3 font-mono text-emerald-300">
                  {symbol}
                  {pricing.dataOutPerGb}/GB
                </td>
                <td className="px-4 py-3 text-slate-400" colSpan={2}>
                  Applied consistently across options
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Scaling & SLA Formula Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-card space-y-3 p-6">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Auto-Scaling Formula
            </h2>
          </div>
          <div className="rounded-xl border border-cyan-500/30 bg-[#090e1f] p-4 font-mono text-xs text-cyan-200">
            instances_required = max(1, ceil(req_per_sec / (instance_capacity ×{" "}
            {autoScaling.targetUtilization})))
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
            <li>
              • <strong>Target Utilization:</strong>{" "}
              {autoScaling.targetUtilization * 100}% per instance
            </li>
            <li>
              • <strong>Minimum Instances:</strong> {autoScaling.minInstances}{" "}
              at every hour (never scales to zero)
            </li>
            <li>
              • <strong>Scale-Up Delay:</strong>{" "}
              {autoScaling.scaleUpDelayHours} hour — new instances queued in
              hour <code className="font-mono">h</code> serve traffic starting in
              hour <code className="font-mono">h + 1</code>
            </li>
            <li>
              • <strong>PaaS Constraint:</strong> Scales{" "}
              {pricing.paas.scaleStep} instance at a time per hour
            </li>
          </ul>
        </div>

        <div className="cw-card space-y-3 p-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <h2 className="text-base font-semibold text-white">
              SLA Breach Detection Rule
            </h2>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 font-mono text-xs text-rose-200">
            SLA_BREACH = traffic_rps &gt; (serving_instances × instance_capacity)
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            While an instance is spinning up during the{" "}
            <strong>1-hour scale-up delay</strong>, incoming traffic is served
            only by the already-running instances.
          </p>
          <ul className="space-y-1.5 text-xs text-slate-400">
            <li>
              • <strong className="text-amber-300">Target Warning:</strong>{" "}
              utilization &gt; 70% (scale-up gets queued for next hour).
            </li>
            <li>
              • <strong className="text-rose-300">SLA Breach:</strong>{" "}
              utilization &gt; 100% (unserved req/s logged and highlighted red on
              the chart).
            </li>
          </ul>
        </div>
      </div>

      {/* Service Model Decision Rules */}
      <div className="cw-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Scale className="h-4 w-4 text-purple-400" />
          <h2 className="text-base font-semibold text-white">
            Service Model Scoring Rules (IaaS vs PaaS vs SaaS)
          </h2>
        </div>

        <div className="space-y-3">
          {SERVICE_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-[#243054] bg-[#090e1f]/80 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-purple-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-purple-300">
                    {rule.id}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {rule.title}
                  </span>
                </div>
                <span className="rounded-full bg-[#161f38] px-2.5 py-0.5 font-mono text-[11px] text-cyan-300 ring-1 ring-[#2d3b66]">
                  {rule.condition}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {rule.explanation}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                <span className="text-emerald-300">
                  <strong>If true:</strong> {rule.outcome}
                </span>
                <span className="text-slate-400">
                  <strong>Otherwise:</strong> {rule.elseOutcome}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Deployment Rules */}
      <div className="cw-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">
            Deployment Model Rules (Public vs Private vs Hybrid)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {DEPLOYMENT_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-[#243054] bg-[#090e1f]/80 p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                  {rule.id}
                </span>
                <span className="text-xs font-semibold text-white">
                  {rule.model}
                </span>
              </div>
              <div className="mb-2 font-mono text-[11px] text-slate-400">
                {rule.condition}
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {rule.reason}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Stateless Architecture Note */}
      <div className="cw-card flex items-start gap-3 p-5 text-xs text-slate-300">
        <TerminalSquare className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
        <div>
          <span className="font-semibold text-white">
            Stateless Application Design:
          </span>{" "}
          All estimation logic in{" "}
          <code className="font-mono text-purple-300">POST /api/estimate</code>{" "}
          is pure and stateless — every call computes its result solely from the
          request payload and{" "}
          <code className="font-mono text-purple-300">
            src/config/rateCard.js
          </code>
          . Saved scenarios live externally in Neon PostgreSQL (with a clearly
          separated local dev file store until{" "}
          <code className="font-mono text-purple-300">DATABASE_URL</code> is
          connected).
        </div>
      </div>
    </div>
  );
}
