import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  RotateCcw,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMhs } from '../context/MhsContext';
import {
  getDefaultSimulatorParams,
  runWhatIfSimulation,
} from '../engine/simulator';
import { StatusBadge } from '../components/StatusBadge';
import { ReadinessSurgePanel } from '../components/ReadinessSurgePanel';
import { SimulatorParams } from '../types/mhs';

export const SimulatorView: React.FC = () => {
  const { state } = useMhs();

  const baselineParams = useMemo(
    () =>
      getDefaultSimulatorParams(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic,
        state.selectedModality
      ),
    [
      state.slots,
      state.providers,
      state.selectedBranch,
      state.policy,
      state.selectedClinic,
      state.selectedModality,
    ]
  );

  const [params, setParams] = useState<SimulatorParams>(baselineParams);

  const result = useMemo(
    () =>
      runWhatIfSimulation(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        params,
        state.selectedClinic,
        state.selectedModality
      ),
    [
      state.slots,
      state.providers,
      state.selectedBranch,
      state.policy,
      params,
      state.selectedClinic,
      state.selectedModality,
    ]
  );

  const applyPreset = (patch: Partial<SimulatorParams>) => {
    setParams({ ...baselineParams, ...patch });
  };

  const chartData = [
    {
      metric: 'Weekly Capacity',
      Before: result.before.weeklyCapacitySlots,
      After: result.after.weeklyCapacitySlots,
    },
    {
      metric: 'Weekly Demand',
      Before: result.before.weeklyDemandSlots,
      After: result.after.weeklyDemandSlots,
    },
    {
      metric: 'Backlog Remaining',
      Before: result.before.backlogRemaining,
      After: result.after.backlogRemaining,
    },
  ];

  const isDark = state.darkMode;
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisTick = isDark ? '#94a3b8' : '#475569';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-sky-500" />
            &ldquo;What-If&rdquo; Capacity &amp; Policy Simulator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sandbox staffing, slot duration, TDY/deployment deductions, and surge scenarios without altering live schedules.
          </p>
        </div>
        <button
          onClick={() => setParams(baselineParams)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Sliders
        </button>
      </div>

      {/* Mass-Event & Readiness Surge Mode */}
      <ReadinessSurgePanel />

      {/* Quick Scenario Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Presets:
        </span>
        <button
          onClick={() => applyPreset({ demandSurgePct: 25 })}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          PCS Season (+25% Demand)
        </button>
        <button
          onClick={() => applyPreset({ tdyLeavePct: 22, providerDelta: -1 })}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          Deployment Wave (22% TDY, -1 Prov)
        </button>
        <button
          onClick={() => applyPreset({ demandSurgePct: 35, noShowRatePct: 9 })}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          Flu / Respiratory Surge (+35%)
        </button>
        <button
          onClick={() => applyPreset({ routineDurationMin: 20, noShowRatePct: 4 })}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          20-Min Routine + SMS Reminders
        </button>
        <button
          onClick={() => applyPreset({ providerDelta: 1, medTechDelta: 1 })}
          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
        >
          +1 PA/NP &amp; +1 Med Tech
        </button>
      </div>

      {/* Main Layout: Sliders Left, Before vs After Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Simulation Parameters
          </h2>

          {/* Active Providers Delta */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">Active Providers (MD/DO/FS/PA/NP)</span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {params.providerDelta >= 0 ? `+${params.providerDelta}` : params.providerDelta} FTE
              </span>
            </div>
            <input
              type="range"
              min={-3}
              max={4}
              step={1}
              value={params.providerDelta}
              onChange={(e) =>
                setParams((p) => ({ ...p, providerDelta: Number(e.target.value) }))
              }
              className="w-full accent-sky-500"
            />
          </div>

          {/* Med Techs Delta */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">Supporting Med Techs / Medics / HMs</span>
              <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                {params.medTechDelta >= 0 ? `+${params.medTechDelta}` : params.medTechDelta} FTE
              </span>
            </div>
            <input
              type="range"
              min={-2}
              max={4}
              step={1}
              value={params.medTechDelta}
              onChange={(e) =>
                setParams((p) => ({ ...p, medTechDelta: Number(e.target.value) }))
              }
              className="w-full accent-teal-500"
            />
          </div>

          {/* Routine Duration */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">Routine Appointment Duration</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {params.routineDurationMin} min
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={40}
              step={5}
              value={params.routineDurationMin}
              onChange={(e) =>
                setParams((p) => ({ ...p, routineDurationMin: Number(e.target.value) }))
              }
              className="w-full accent-sky-500"
            />
          </div>

          {/* Acute Duration */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">Acute / Urgent Slot Duration</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                {params.acuteDurationMin} min
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={30}
              step={5}
              value={params.acuteDurationMin}
              onChange={(e) =>
                setParams((p) => ({ ...p, acuteDurationMin: Number(e.target.value) }))
              }
              className="w-full accent-rose-500"
            />
          </div>

          {/* TDY / Leave / Deployment Deduction */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">TDY / Leave / Deployment Deduction</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {params.tdyLeavePct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={1}
              value={params.tdyLeavePct}
              onChange={(e) =>
                setParams((p) => ({ ...p, tdyLeavePct: Number(e.target.value) }))
              }
              className="w-full accent-amber-500"
            />
          </div>

          {/* No-Show / Late Cancel Rate */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">No-Show / Late Cancel Rate</span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {params.noShowRatePct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={params.noShowRatePct}
              onChange={(e) =>
                setParams((p) => ({ ...p, noShowRatePct: Number(e.target.value) }))
              }
              className="w-full accent-amber-500"
            />
          </div>

          {/* Weekly Demand Surge */}
          <div>
            <div className="flex justify-between text-xs font-medium mb-1">
              <span className="text-slate-700 dark:text-slate-300">Weekly Demand Surge (PCS / Flu / Wave)</span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {params.demandSurgePct >= 0 ? `+${params.demandSurgePct}%` : `${params.demandSurgePct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-20}
              max={50}
              step={5}
              value={params.demandSurgePct}
              onChange={(e) =>
                setParams((p) => ({ ...p, demandSurgePct: Number(e.target.value) }))
              }
              className="w-full accent-indigo-500"
            />
          </div>
        </div>

        {/* Side-by-Side Before vs After Impact */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Capacity Impact */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Weekly Patient Capacity
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-lg font-semibold text-slate-400 line-through">
                  {result.before.weeklyCapacitySlots}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {result.after.weeklyCapacitySlots}
                </span>
              </div>
              <div
                className={`mt-1 text-xs font-semibold inline-flex items-center gap-1 ${
                  result.deltas.capacitySlots >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {result.deltas.capacitySlots >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {result.deltas.capacitySlots >= 0 ? '+' : ''}
                {result.deltas.capacitySlots} slots/wk
              </div>
            </div>

            {/* Projected ATC Compliance */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Projected ATC %
                </span>
                <StatusBadge status={result.after.complianceStatus} />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-lg font-semibold text-slate-400">
                  {result.before.projectedAtcCompliancePct}%
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {result.after.projectedAtcCompliancePct}%
                </span>
              </div>
              <div
                className={`mt-1 text-xs font-semibold ${
                  result.deltas.atcCompliancePct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {result.deltas.atcCompliancePct >= 0 ? '+' : ''}
                {result.deltas.atcCompliancePct} pts vs live
              </div>
            </div>

            {/* Backlog Remaining */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Unmet Weekly Backlog
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-lg font-semibold text-slate-400">
                  {result.before.backlogRemaining}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {result.after.backlogRemaining}
                </span>
              </div>
              <div
                className={`mt-1 text-xs font-semibold ${
                  result.deltas.backlogRemaining <= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {result.deltas.backlogRemaining <= 0 ? '' : '+'}
                {result.deltas.backlogRemaining} patients/wk
              </div>
            </div>
          </div>

          {/* Comparison Bar Chart */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Before vs. After Capacity &amp; Backlog Impact
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="metric" tick={{ fill: axisTick, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisTick, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#cbd5e1',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Before" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="After" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Secondary Operational Summary Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Clinical Hours</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {result.before.effectiveClinicalHours}h &rarr; {result.after.effectiveClinicalHours}h
                </div>
              </div>
              <div>
                <div className="text-slate-500">Utilization</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {result.before.utilizationPct}% &rarr; {result.after.utilizationPct}%
                </div>
              </div>
              <div>
                <div className="text-slate-500">Avg Time / Pt</div>
                <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                  {result.before.avgTimePerPatientMin}m &rarr; {result.after.avgTimePerPatientMin}m
                </div>
              </div>
              <div>
                <div className="text-slate-500">Compliance State</div>
                <div className="mt-0.5">
                  <StatusBadge status={result.after.complianceStatus} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
