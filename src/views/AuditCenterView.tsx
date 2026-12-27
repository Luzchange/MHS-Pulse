import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  Printer,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import { StatusBadge } from '../components/StatusBadge';
import { AuditFinding } from '../types/mhs';

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AuditCenterView: React.FC = () => {
  const {
    state,
    kpis,
    tnaMetrics,
    auditFindings,
    applyAuditAutoFix,
    exportStateJson,
    exportScheduleCsv,
  } = useMhs();

  const [lastActionMsg, setLastActionMsg] = useState<string | null>(null);

  const handleAutoFix = (finding: AuditFinding) => {
    applyAuditAutoFix(finding);
    setLastActionMsg(`Applied fix: ${finding.autoFixLabel ?? finding.title}`);
    setTimeout(() => setLastActionMsg(null), 4000);
  };

  const handleExportJson = () => {
    downloadBlob(
      exportStateJson(),
      `mhs-pulse-template-${state.selectedBranch.toLowerCase().replace(/[^a-z0-9]/g, '-')}.json`,
      'application/json'
    );
  };

  const handleExportCsv = () => {
    downloadBlob(
      exportScheduleCsv(),
      `mhs-pulse-schedule-${state.selectedBranch.toLowerCase().replace(/[^a-z0-9]/g, '-')}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const severityStyles: Record<AuditFinding['severity'], string> = {
    CRITICAL: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    HIGH: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    MEDIUM: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    INFO: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-sky-500" />
            Group Practice Manager (GPM) Audit &amp; Action Center
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Automated template compliance scanner, one-click remediations, and Commander stand-up readiness briefs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-500" /> Export JSON
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" /> Print Commander Brief
          </button>
        </div>
      </div>

      {lastActionMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 no-print">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{lastActionMsg} — Dashboard KPIs and Audit Engine recalculated.</span>
        </div>
      )}

      {/* Automated Audit Findings List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Prioritized GPM Audit Findings ({auditFindings.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Live scan against DHA ATC &amp; template guardrails
          </span>
        </div>

        {auditFindings.length === 0 ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <div className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
              All DHA Schedule &amp; ATC Guardrails Passing
            </div>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
              No frozen slot violations, burnout admin floor breaches, or acute capacity deficits detected.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {auditFindings.map((f) => (
              <div
                key={f.id}
                className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        severityStyles[f.severity]
                      }`}
                    >
                      {f.severity === 'CRITICAL' ? (
                        <ShieldAlert className="w-3 h-3" />
                      ) : f.severity === 'HIGH' ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <Info className="w-3 h-3" />
                      )}
                      {f.severity}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      {f.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {f.description}
                  </p>
                  <div className="text-xs text-sky-700 dark:text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-md px-2.5 py-1.5 mt-2">
                    <strong>Recommended Action:</strong> {f.recommendation}
                  </div>
                </div>

                {f.canAutoFix && (
                  <button
                    onClick={() => handleAutoFix(f)}
                    className="no-print shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {f.autoFixLabel ?? 'Apply Fix'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Print-Friendly Readiness & Leadership Brief */}
      <div className="print-card rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-bold">
              UNCLASSIFIED // ZERO PHI-PII // COMMANDER STAND-UP BRIEF
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
              {state.facilityName} — {state.selectedBranch} Readiness &amp; ATC Executive Summary
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={kpis.complianceStatus} size="md" />
            <span className="text-xs font-mono text-slate-500">
              {new Date().toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Overall ATC Compliance</div>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {kpis.overallAtcCompliancePct}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Net Clinical Capacity</div>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {kpis.netClinicalHoursPerWeek} hrs ({kpis.totalBookableSlots} slots)
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Template Utilization</div>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {kpis.templateUtilizationPct}% (No-Show: {kpis.noShowRatePct}%)
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Frozen / Blocked Ratio</div>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {kpis.frozenRatioPct}% ({kpis.totalFrozenSlots} slots)
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2">Access Category</th>
                <th className="px-3 py-2">DHA Target</th>
                <th className="px-3 py-2">Est. TNA (Days)</th>
                <th className="px-3 py-2">Compliance %</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {tnaMetrics.map((m) => (
                <tr key={m.apptType}>
                  <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                    {m.label}
                  </td>
                  <td className="px-3 py-2 font-mono">&le; {m.targetDays}d</td>
                  <td className="px-3 py-2 font-mono font-bold">{m.tnaDays}d</td>
                  <td className="px-3 py-2 font-mono">{m.compliancePct}%</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
          <span>
            Generated by MHS Pulse · Zero PHI/PII Anonymized Slot Architecture
          </span>
          <button
            onClick={handleExportCsv}
            className="no-print inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-semibold"
          >
            <Download className="w-3 h-3" /> Download Anonymized CSV
          </button>
        </div>
      </div>
    </div>
  );
};
