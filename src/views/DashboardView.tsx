import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  Building2,
  CalendarClock,
  Clock,
  Gauge,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserX,
  Video,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMhs } from '../context/MhsContext';
import { StatusBadge } from '../components/StatusBadge';
import { VISIT_MODALITIES, getEffectiveAtcTarget } from '../data/dhaConfig';
import { ModalityFilter } from '../types/mhs';

export const DashboardView: React.FC = () => {
  const {
    state,
    kpis,
    tnaMetrics,
    weeklyTrend,
    supplyDemand,
    providerDuty,
    modalityStats,
    providerCognitiveLoad,
    lobbyWaitCascade,
    auditFindings,
    setActiveView,
    setSelectedModality,
    setLobbyOverrunVarianceMin,
  } = useMhs();

  const routineTarget = getEffectiveAtcTarget('Routine', state.policy) ?? 7;
  const wellnessTarget = getEffectiveAtcTarget('Wellness/PHA', state.policy) ?? 28;
  const criticalCount = auditFindings.filter(
    (f) => f.severity === 'CRITICAL' || f.severity === 'HIGH'
  ).length;

  const isDark = state.darkMode;
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisTick = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  const mismatchAlert =
    supplyDemand.some((s) => s.apptType === 'Acute' && s.mismatchFlag === 'DEFICIT') &&
    supplyDemand.some((s) => s.apptType === 'Wellness/PHA' && s.mismatchFlag === 'SURPLUS');

  const modalityOptions: ModalityFilter[] = ['All Modalities', ...VISIT_MODALITIES];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Executive ATC &amp; Capacity Dashboard
            </h1>
            <StatusBadge status={kpis.complianceStatus} size="md" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {state.facilityName} · Clinic:{' '}
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {state.selectedClinic}
            </span>{' '}
            · Branch:{' '}
            <span className="font-semibold text-sky-600 dark:text-sky-400">
              {state.selectedBranch}
            </span>{' '}
            ({kpis.activeProvidersCount} Providers, {kpis.activeMedTechsCount} Med Techs)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Modality Filter */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {modalityOptions.map((mod) => {
              const active = state.selectedModality === mod;
              const short =
                mod === 'All Modalities'
                  ? 'All'
                  : mod === 'In-Person'
                  ? 'In-Person'
                  : mod === 'Telephone'
                  ? 'Phone'
                  : 'Video';
              return (
                <button
                  key={mod}
                  onClick={() => setSelectedModality(mod)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>

          {criticalCount > 0 && (
            <button
              onClick={() => setActiveView('audit')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{criticalCount} GPM Alerts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Top KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Net Clinical Hrs/Wk</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {kpis.netClinicalHoursPerWeek}
            <span className="text-xs font-normal text-slate-500 ml-1">hrs</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Virtual share: {kpis.virtualSharePct}%
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Bookable Slots/Wk</span>
            <CalendarClock className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {kpis.totalBookableSlots}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {kpis.totalFrozenSlots} frozen ({kpis.frozenRatioPct}%)
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Avg Time / Patient</span>
            <Activity className="w-4 h-4 text-teal-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {kpis.weightedAvgTimePerPatient}
            <span className="text-xs font-normal text-slate-500 ml-1">min</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Lobby wait: {kpis.avgLobbyWaitMin}m / 30m
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Template Utilization</span>
            <Gauge className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {kpis.templateUtilizationPct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Room collisions:{' '}
            <span
              className={
                kpis.examRoomCollisionCount > 0 ? 'text-rose-500 font-bold' : 'text-emerald-500'
              }
            >
              {kpis.examRoomCollisionCount}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>No-Show Rate</span>
            <UserX className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {kpis.noShowRatePct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Benchmark: &lt; 5.0%
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Overall ATC</span>
            <ShieldCheck className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {kpis.overallAtcCompliancePct}%
            </span>
          </div>
          <div className="mt-1">
            <StatusBadge status={kpis.complianceStatus} />
          </div>
        </div>
      </div>

      {/* Modality Throughput & Exam Room Relief Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {modalityStats.map((m) => {
          const Icon =
            m.modality === 'In-Person'
              ? Building2
              : m.modality === 'Video / DHA Connected Health'
              ? Video
              : Phone;
          const accent =
            m.modality === 'In-Person'
              ? 'text-sky-500'
              : m.modality === 'Video / DHA Connected Health'
              ? 'text-indigo-500'
              : 'text-teal-500';
          return (
            <div
              key={m.modality}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5 shadow-sm flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Icon className={`w-4 h-4 ${accent}`} />
                  {m.modality}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {m.slotCount} slots ({m.sharePct}%) · Avg{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {m.avgDurationMin} min
                  </strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                  {m.clinicalHours}h
                </div>
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  {m.examRoomHoursSaved > 0
                    ? `${m.examRoomHoursSaved}h rooms saved`
                    : 'Uses exam rooms'}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Third Next Available (TNA) Tracker */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-500" />
              Third Next Available (TNA) Access Tracker
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estimated calendar days to the 3rd open appointment (filters single-slot cancellation noise)
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>PASS &ge; 90%</span>
            <span>·</span>
            <span>WATCH 75–89%</span>
            <span>·</span>
            <span>BREACH &lt; 75%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tnaMetrics.map((m) => {
            const pctOfTarget = Math.min(
              100,
              Math.round((m.tnaDays / Math.max(1, m.targetDays)) * 100)
            );
            const barColor =
              m.status === 'PASS'
                ? 'bg-emerald-500'
                : m.status === 'WATCH'
                ? 'bg-amber-500'
                : 'bg-rose-500';
            return (
              <div
                key={m.apptType}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {m.apptType}
                  </span>
                  <StatusBadge status={m.status} />
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      {m.tnaDays}
                    </span>
                    <span className="text-xs text-slate-500 ml-1">days</span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Target &le; {m.targetDays}d
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${Math.max(10, pctOfTarget)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Compliance: {m.compliancePct}%</span>
                  <span>{m.openSlotsThisWeek} open/wk</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1: Weekly Wait-Time Trend + Supply vs Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              4-Week Rolling Wait-Time Trend vs. DHA Targets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mean days waited vs 1d Acute, {routineTarget}d Routine, and {wellnessTarget}d Wellness targets
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="weekLabel" tick={{ fill: axisTick, fontSize: 12 }} />
                <YAxis
                  tick={{ fill: axisTick, fontSize: 12 }}
                  label={{
                    value: 'Days',
                    angle: -90,
                    position: 'insideLeft',
                    fill: axisTick,
                    fontSize: 11,
                  }}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <ReferenceLine
                  y={1}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: '1d Acute', fill: '#ef4444', fontSize: 10, position: 'right' }}
                />
                <ReferenceLine
                  y={routineTarget}
                  stroke="#0ea5e9"
                  strokeDasharray="4 4"
                  label={{
                    value: `${routineTarget}d Routine`,
                    fill: '#0ea5e9',
                    fontSize: 10,
                    position: 'right',
                  }}
                />
                <ReferenceLine
                  y={wellnessTarget}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  label={{
                    value: `${wellnessTarget}d Wellness`,
                    fill: '#10b981',
                    fontSize: 10,
                    position: 'right',
                  }}
                />
                <Line type="monotone" dataKey="Acute" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Routine" stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Wellness" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Specialty" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Weekly Supply vs. Demand by Appointment Type
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highlights template slot mismatches across bookable care categories
              </p>
            </div>
            {mismatchAlert && (
              <span className="shrink-0 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                Mismatch Detected
              </span>
            )}
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplyDemand} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="shortLabel" tick={{ fill: axisTick, fontSize: 11 }} />
                <YAxis tick={{ fill: axisTick, fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="supply" name="Template Supply" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="demand" name="Weekly Demand" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: 30-Min In-Clinic Lobby Wait Curve + Provider Burnout & Cognitive Load Index */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 30-Minute In-Clinic Lobby Wait Time Tracker */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500" />
                  30-Min In-Clinic Lobby Wait Cascade (Intraday 07:30–16:00)
                </h2>
                <StatusBadge status={lobbyWaitCascade.status} />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Avg: <strong>{lobbyWaitCascade.avgLobbyWaitMin}m</strong> · 90th Percentile:{' '}
                <strong>{lobbyWaitCascade.p90LobbyWaitMin}m</strong> · Peak:{' '}
                <strong>
                  {lobbyWaitCascade.peakWaitMin}m at {lobbyWaitCascade.peakTimeBlock}
                </strong>
              </p>
            </div>

            <div className="w-48 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5">
              <div className="flex justify-between text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                <span>Overrun Variance</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  +{state.lobbyOverrunVarianceMin}m / visit
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={state.lobbyOverrunVarianceMin}
                onChange={(e) => setLobbyOverrunVarianceMin(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={lobbyWaitCascade.curve}
                margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="timeBlock" tick={{ fill: axisTick, fontSize: 10 }} />
                <YAxis
                  tick={{ fill: axisTick, fontSize: 11 }}
                  unit="m"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine
                  y={30}
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  label={{
                    value: '30m TRICARE Std',
                    fill: '#ef4444',
                    fontSize: 10,
                    position: 'right',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="avgWaitMin"
                  name="Avg Lobby Wait (m)"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="p90WaitMin"
                  name="90th Pct Wait (m)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="4 2"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {lobbyWaitCascade.status !== 'PASS' && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
              <strong>Targeted Fix:</strong> Insert a mid-morning 15–20 min &ldquo;catch-up / flex&rdquo; buffer at{' '}
              <span className="font-mono font-bold">{lobbyWaitCascade.suggestedCatchUpBlock}</span> to prevent afternoon lobby waits from exceeding 30 minutes.
            </div>
          )}
        </div>

        {/* Provider Burnout & Cognitive Load Index */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-rose-500" />
                Provider Burnout &amp; Cognitive Load Index
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Streak cap: {state.policy.validation.maxConsecutiveHighIntensity}+ visits · Admin buffer floor: {state.policy.validation.minAdminBufferRatioPct}%
              </p>
            </div>
          </div>

          <div className="overflow-y-auto max-h-72 divide-y divide-slate-200 dark:divide-slate-800 text-xs flex-1">
            {providerCognitiveLoad.map((c) => {
              const badgeClass =
                c.status === 'Sustainable'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : c.status === 'Elevated'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
              return (
                <div key={c.providerId} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      Load: {c.avgDailyCognitiveLoad} · Streak: {c.maxHighIntensityStreak} · Buffer: {c.adminBufferRatioPct}%
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badgeClass}`}
                  >
                    {c.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts Row 3: Provider Duty Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Provider Weekly Duty Breakdown (Hours / Week)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Direct Patient Care vs. Admin/Charting, Military Readiness/PT, TDY/Leave, and Frozen/Hold blocks
            </p>
          </div>
          <button
            onClick={() => setActiveView('schedule')}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            Edit Provider Templates <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={providerDuty}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis type="number" tick={{ fill: axisTick, fontSize: 11 }} unit="h" />
              <YAxis
                type="category"
                dataKey="name"
                width={155}
                tick={{ fill: axisTick, fontSize: 11 }}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="directCareHrs" name="Direct Care" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="adminHrs" name="Admin/Charting" stackId="a" fill="#64748b" />
              <Bar dataKey="readinessHrs" name="Mil Duty/PT" stackId="a" fill="#6366f1" />
              <Bar dataKey="tdyLeaveHrs" name="TDY/Leave" stackId="a" fill="#f59e0b" />
              <Bar dataKey="frozenHrs" name="Frozen/Hold" stackId="a" fill="#f43f5e" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
