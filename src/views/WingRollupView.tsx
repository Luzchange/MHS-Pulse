import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  DollarSign,
  Grid,
  Target,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMhs } from '../context/MhsContext';
import { StatusBadge } from '../components/StatusBadge';
import { getEffectiveAtcTarget } from '../data/dhaConfig';

function heatCellClass(level: 'good' | 'warn' | 'bad'): string {
  if (level === 'good') {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold';
  }
  if (level === 'warn') {
    return 'bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold';
  }
  return 'bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold';
}

function pctLevel(pct: number): 'good' | 'warn' | 'bad' {
  if (pct >= 90) return 'good';
  if (pct >= 75) return 'warn';
  return 'bad';
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const WingRollupView: React.FC = () => {
  const {
    state,
    clinicHeatmap,
    tricareLeakage,
    setSelectedClinic,
    setActiveView,
    updatePolicy,
  } = useMhs();

  const routineTarget = getEffectiveAtcTarget('Routine', state.policy) ?? 7;
  const wellnessTarget = getEffectiveAtcTarget('Wellness/PHA', state.policy) ?? 28;
  const isDark = state.darkMode;

  const handleCostChange = (
    field: 'deferredPrimaryCareCost' | 'deferredSpecialtyCost',
    value: number
  ) => {
    updatePolicy((prev) => ({
      ...prev,
      leakageCosts: {
        ...prev.leakageCosts,
        [field]: Math.max(50, value),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Grid className="w-5 h-5 text-sky-500" />
            Multi-Clinic Wing Rollup Heatmap &amp; TRICARE Leakage Estimator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Command-level ATC matrix across all MTF clinics ({state.selectedBranch}) with civilian TRICARE network deferral cost modeling.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
            PASS &ge; 90%
          </span>
          <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold">
            WATCH 75–89%
          </span>
          <span className="px-2 py-1 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300 font-bold">
            BREACH &lt; 75%
          </span>
        </div>
      </div>

      {/* Color-Coded ATC Heatmap Matrix */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Wing / MTF Access-to-Care Heatmap Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any clinic row to drill into its Executive Dashboard
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Clinic / Flight</th>
                <th className="px-3 py-3 text-center">Acute 24h</th>
                <th className="px-3 py-3 text-center">Routine {routineTarget}d</th>
                <th className="px-3 py-3 text-center">Well/Spec {wellnessTarget}d</th>
                <th className="px-3 py-3 text-center">Utilization %</th>
                <th className="px-3 py-3 text-center">Frozen %</th>
                <th className="px-3 py-3 text-center">No-Show %</th>
                <th className="px-3 py-3 text-center">TNA Days</th>
                <th className="px-3 py-3 text-center">Room Collisions</th>
                <th className="px-3 py-3 text-center">Lobby Wait</th>
                <th className="px-3 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {clinicHeatmap.map((row) => {
                const utilLevel =
                  row.utilizationPct >= 82 && row.utilizationPct <= 95
                    ? 'good'
                    : row.utilizationPct >= 70
                    ? 'warn'
                    : 'bad';
                const frozenLevel =
                  row.frozenPct <= 6
                    ? 'good'
                    : row.frozenPct <= state.policy.validation.maxFrozenPct
                    ? 'warn'
                    : 'bad';
                const noShowLevel =
                  row.noShowPct <= 5 ? 'good' : row.noShowPct <= 8 ? 'warn' : 'bad';
                const tnaLevel =
                  row.tnaDays <= 2.5 ? 'good' : row.tnaDays <= 5 ? 'warn' : 'bad';
                const collisionLevel =
                  row.roomCollisions === 0
                    ? 'good'
                    : row.roomCollisions <= 3
                    ? 'warn'
                    : 'bad';
                const lobbyLevel =
                  row.avgLobbyWaitMin <= 24
                    ? 'good'
                    : row.avgLobbyWaitMin <= state.policy.validation.maxLobbyWaitMin
                    ? 'warn'
                    : 'bad';

                return (
                  <tr
                    key={row.clinic}
                    onClick={() => {
                      setSelectedClinic(row.clinic);
                      setActiveView('dashboard');
                    }}
                    className="hover:bg-sky-500/5 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{row.clinic}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <div className="text-[11px] font-normal text-slate-500">
                        {row.providerCount} staff · {row.usableExamRooms} rooms
                      </div>
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(pctLevel(row.acute24hPct))}`}>
                      {row.acute24hPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(pctLevel(row.routine7dPct))}`}>
                      {row.routine7dPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(pctLevel(row.wellnessSpec28dPct))}`}>
                      {row.wellnessSpec28dPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(utilLevel)}`}>
                      {row.utilizationPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(frozenLevel)}`}>
                      {row.frozenPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(noShowLevel)}`}>
                      {row.noShowPct}%
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(tnaLevel)}`}>
                      {row.tnaDays}d
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(collisionLevel)}`}>
                      {row.roomCollisions}
                    </td>
                    <td className={`px-3 py-3 text-center font-mono ${heatCellClass(lobbyLevel)}`}>
                      {row.avgLobbyWaitMin}m
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusBadge status={row.overallStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* TRICARE Network Referral / Leakage Estimator */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-500" />
              TRICARE Network Referral &amp; Care Recapture Estimator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Estimates civilian network deferral volume &amp; financial leakage when Acute (24h) or Specialty/Wellness (28d) targets breach.
            </p>
          </div>

          {/* Editable Unit-Cost Assumptions */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
            <div className="text-xs">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">
                Primary Care Network Cost ($)
              </label>
              <input
                type="number"
                min={50}
                max={2000}
                step={15}
                value={state.policy.leakageCosts.deferredPrimaryCareCost}
                onChange={(e) =>
                  handleCostChange('deferredPrimaryCareCost', Number(e.target.value))
                }
                className="mt-0.5 w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div className="text-xs">
              <label className="block text-[10px] font-semibold uppercase text-slate-500">
                Specialty Network Cost ($)
              </label>
              <input
                type="number"
                min={100}
                max={5000}
                step={25}
                value={state.policy.leakageCosts.deferredSpecialtyCost}
                onChange={(e) =>
                  handleCostChange('deferredSpecialtyCost', Number(e.target.value))
                }
                className="mt-0.5 w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Leakage KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            <div className="text-xs text-slate-500 flex items-center justify-between">
              <span>Est. Deferred Visits / Mo</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {tricareLeakage.totalMonthlyDeferred}
              <span className="text-xs font-normal text-slate-500 ml-1">appts/mo</span>
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
            <div className="text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between font-medium">
              <span>Monthly Network Leakage</span>
              <TrendingDown className="w-4 h-4 text-rose-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {formatUsd(tricareLeakage.totalMonthlyCost)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Purchased-care spend at risk
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            <div className="text-xs text-slate-500 flex items-center justify-between">
              <span>Annualized Leakage Impact</span>
              <Building2 className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {formatUsd(tricareLeakage.totalAnnualizedCost)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              12-month projected deferral
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
            <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between font-medium">
              <span>Slots Needed to Recapture</span>
              <Target className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              +{tricareLeakage.totalWeeklySlotsToRecapture}
              <span className="text-xs font-normal text-slate-500 ml-1">slots/wk</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              In-house capacity to eliminate leakage
            </div>
          </div>
        </div>

        {/* Breakdown Table & Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Clinic</th>
                  <th className="px-3 py-2.5 text-right">Deferred/Mo</th>
                  <th className="px-3 py-2.5 text-right">Monthly Cost</th>
                  <th className="px-3 py-2.5 text-right">Recapture Need</th>
                  <th className="px-3 py-2.5">Primary Driver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {tricareLeakage.rows.map((r) => (
                  <tr key={r.clinic}>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {r.clinic}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">{r.monthlyDeferredTotal}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                      {formatUsd(r.monthlyLeakageCost)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      +{r.slotsNeededPerWeekToRecapture}/wk
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                      {r.primaryDriver}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/50">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Monthly TRICARE Network Cost by Clinic ($)
            </h3>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={tricareLeakage.rows}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                  />
                  <XAxis
                    dataKey="clinic"
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 10 }}
                    tickFormatter={(v: string) => v.split(' ')[0]}
                  />
                  <YAxis
                    tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 10 }}
                    tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(val: number) => [formatUsd(val), 'Monthly Leakage']}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#cbd5e1',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="monthlyLeakageCost" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
