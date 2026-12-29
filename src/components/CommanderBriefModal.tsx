import React from 'react';
import {
  AlertTriangle,
  Clock,
  DollarSign,
  Printer,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import { StatusBadge } from './StatusBadge';
import { MhsPulseIcon } from './MhsPulseIcon';

interface CommanderBriefModalProps {
  open: boolean;
  onClose: () => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const CommanderBriefModal: React.FC<CommanderBriefModalProps> = ({
  open,
  onClose,
}) => {
  const {
    state,
    kpis,
    tnaMetrics,
    auditFindings,
    modalityStats,
    tricareLeakage,
    examRoomCollisions,
    lobbyWaitCascade,
  } = useMhs();

  if (!open) return null;

  const top3Bottlenecks = auditFindings.slice(0, 3);
  const lobbyStatus = lobbyWaitCascade.status;
  const hygiene = state.dataHygiene;

  const virtualHoursSaved = modalityStats
    .filter((m) => m.modality !== 'In-Person')
    .reduce((a, b) => a + b.examRoomHoursSaved, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 print:static print:p-0 print:bg-white">
      <div className="brief-print-root w-full max-w-4xl max-h-[92vh] overflow-y-auto print:max-h-none print:overflow-visible rounded-2xl print:rounded-none border border-slate-200 dark:border-slate-700 print:border-none bg-white dark:bg-slate-900 print:bg-white text-slate-900 dark:text-slate-100 print:text-slate-900 shadow-2xl print:shadow-none">
        {/* Toolbar (hidden in print) */}
        <div className="no-print sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <ShieldCheck className="w-4 h-4" />
            Executive Brief Mode — Single-Page Commander Stand-Up Snapshot
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
              aria-label="Close Executive Brief"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Single-Page Print/PDF Brief Body */}
        <div className="p-6 space-y-5">
          {/* Brief Masthead */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 dark:border-slate-700 print:border-slate-900 pb-3">
            <div className="flex items-start gap-3">
              <MhsPulseIcon size={40} variant="monochrome" className="shrink-0 mt-0.5" />
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 print:text-slate-600">
                  UNCLASSIFIED // ZERO PHI-PII // MHS PULSE READINESS SNAPSHOT
                </div>
                <h1 className="text-lg font-extrabold tracking-tight mt-0.5">
                  {state.facilityName}
                </h1>
                <div className="text-xs text-slate-600 dark:text-slate-400 print:text-slate-600">
                  Command Scope: <strong>{state.selectedClinic}</strong> · Branch:{' '}
                  <strong>{state.selectedBranch}</strong> · Staff:{' '}
                  <strong>
                    {kpis.activeProvidersCount} Providers / {kpis.activeMedTechsCount} Med Techs
                  </strong>
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <StatusBadge status={kpis.complianceStatus} size="md" />
              <div className="text-[11px] font-mono text-slate-500 mt-1">
                Brief Date: {new Date().toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* Core Readiness KPIs + 30-Min Lobby Wait Tracker */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 print:border-slate-300 p-3">
              <div className="text-[11px] text-slate-500">Overall ATC Compliance</div>
              <div className="text-2xl font-extrabold mt-0.5">
                {kpis.overallAtcCompliancePct}%
              </div>
              <div className="text-[10px] text-slate-500">
                {kpis.netClinicalHoursPerWeek} hrs · {kpis.totalBookableSlots} slots/wk
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 print:border-slate-300 p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> 30-Min Lobby Wait
                </span>
                <StatusBadge status={lobbyStatus} />
              </div>
              <div className="text-2xl font-extrabold mt-0.5">
                {lobbyWaitCascade.avgLobbyWaitMin}
                <span className="text-xs font-normal text-slate-500 ml-1">min avg</span>
              </div>
              <div className="text-[10px] text-slate-500">
                P90: {lobbyWaitCascade.p90LobbyWaitMin}m · Std: &le; {state.policy.validation.maxLobbyWaitMin}m
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 print:border-slate-300 p-3">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Video className="w-3 h-3 text-indigo-500" /> Virtual / Room Relief
              </div>
              <div className="text-2xl font-extrabold mt-0.5">
                {kpis.virtualSharePct}%
              </div>
              <div className="text-[10px] text-slate-500">
                {virtualHoursSaved.toFixed(1)} room hrs saved · {examRoomCollisions.length} collisions
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 print:border-slate-300 p-3">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-rose-500" /> Est. TRICARE Leakage
              </div>
              <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 print:text-rose-700 mt-0.5">
                {formatUsd(tricareLeakage.totalMonthlyCost)}
              </div>
              <div className="text-[10px] text-slate-500">
                {tricareLeakage.totalMonthlyDeferred} deferred/mo (+{tricareLeakage.totalWeeklySlotsToRecapture} slots/wk)
              </div>
            </div>
          </div>

          {/* DHA ATC Category Compliance Table */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 print:text-slate-700 mb-2">
              DHA Access-to-Care (ATC) Compliance by Category
            </h2>
            <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800 print:border-slate-300">
              <thead className="bg-slate-100 dark:bg-slate-950 print:bg-slate-100 text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">DHA Target</th>
                  <th className="px-3 py-2">Est. TNA</th>
                  <th className="px-3 py-2">Compliance %</th>
                  <th className="px-3 py-2">Open Slots/Wk</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 print:divide-slate-300">
                {tnaMetrics.map((m) => (
                  <tr key={m.apptType}>
                    <td className="px-3 py-2 font-semibold">{m.label}</td>
                    <td className="px-3 py-2 font-mono">&le; {m.targetDays}d</td>
                    <td className="px-3 py-2 font-mono font-bold">{m.tnaDays}d</td>
                    <td className="px-3 py-2 font-mono">{m.compliancePct}%</td>
                    <td className="px-3 py-2 font-mono">{m.openSlotsThisWeek}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Top 3 Clinic Bottlenecks & Recommended Adjustments for Next Week */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 print:text-slate-700 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Top 3 Clinic Bottlenecks &amp; Recommended Template Adjustments (Next Week)
            </h2>
            {top3Bottlenecks.length === 0 ? (
              <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                No critical bottlenecks detected — all DHA ATC, exam room, and template guardrails are passing.
              </div>
            ) : (
              <div className="space-y-2">
                {top3Bottlenecks.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 print:border-slate-300 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">
                        #{idx + 1} [{item.severity}] {item.title}
                      </span>
                      <span className="text-[10px] uppercase font-semibold text-slate-500">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 print:text-slate-700 mt-1">
                      <strong>Action:</strong> {item.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Attestation + Data Hygiene Disclaimer Badge */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 print:border-slate-300 space-y-1.5 text-[10px] text-slate-500">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                Military Health System — Provider Utilization, Load &amp; Scheduling Engine (MHS Pulse) · Developed by Guru
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold border ${
                  hygiene.scorePct >= 90
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 print:text-emerald-800'
                    : hygiene.scorePct >= 75
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300 print:text-amber-800'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 print:text-rose-800'
                }`}
              >
                Data Hygiene Score: {hygiene.scorePct}% ({hygiene.sourceLabel})
              </span>
            </div>
            <div>
              <strong>Disclaimer:</strong> Strictly anonymized slot data — NO PHI/PII. Unofficial planning tool; no endorsement by the U.S. Air Force, Army, Navy, USMC, Space Force, DHA, or DoD is implied.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
