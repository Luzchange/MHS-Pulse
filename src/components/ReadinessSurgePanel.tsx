import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Flame,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import { SURGE_PRESETS, SurgePresetMeta } from '../engine/surgeEngine';

export const ReadinessSurgePanel: React.FC = () => {
  const { state, setReadinessSurge, clearReadinessSurge, surgeImpact } = useMhs();
  const surge = state.readinessSurge;

  const activatePreset = (preset: SurgePresetMeta) => {
    setReadinessSurge({
      active: true,
      preset: preset.id,
      durationDays: preset.durationDays,
      providersPulledPct: preset.providersPulledPct,
      medTechsPulledPct: preset.medTechsPulledPct,
    });
  };

  return (
    <div
      className={`rounded-xl border p-4 transition-all shadow-sm ${
        surge.active
          ? 'border-amber-500/50 bg-amber-500/5 dark:bg-amber-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70'
      }`}
    >
      {/* Top Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div
            className={`p-1.5 rounded-lg ${
              surge.active
                ? 'bg-amber-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-amber-500'
            }`}
          >
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Mass-Event &amp; Readiness Surge Mode
              </h2>
              {surge.active && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white">
                  SURGE ACTIVE: {surgeImpact.presetLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Non-destructive military event overlay — models displaced slots, peak ATC wait, and recovery window without altering baseline templates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {surge.active ? (
            <button
              onClick={clearReadinessSurge}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear Surge / Restore Baseline
            </button>
          ) : (
            <button
              onClick={() => activatePreset(SURGE_PRESETS[0])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-sm"
            >
              <Flame className="w-3.5 h-3.5" /> Activate Readiness Surge
            </button>
          )}
        </div>
      </div>

      {/* Preset Selector Pills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SURGE_PRESETS.map((p) => {
          const isSelected = surge.active && surge.preset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => activatePreset(p)}
              title={p.shortDesc}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                isSelected
                  ? 'bg-amber-600 border-amber-500 text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Active Surge Controls & Backlog/Recovery Calculator */}
      {surge.active && (
        <div className="mt-4 space-y-4 pt-3 border-t border-amber-500/25">
          {/* Custom / Fine-Tune Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600 dark:text-slate-300">Event Duration</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  {surge.durationDays} day{surge.durationDays > 1 ? 's' : ''}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={surge.durationDays}
                onChange={(e) =>
                  setReadinessSurge((s) => ({
                    ...s,
                    preset: s.preset === 'none' ? 'custom' : s.preset,
                    durationDays: Number(e.target.value),
                  }))
                }
                className="w-full accent-amber-500"
              />
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600 dark:text-slate-300">Providers Pulled (%)</span>
                <span className="font-mono text-rose-600 dark:text-rose-400">
                  {surge.providersPulledPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={surge.providersPulledPct}
                onChange={(e) =>
                  setReadinessSurge((s) => ({
                    ...s,
                    providersPulledPct: Number(e.target.value),
                  }))
                }
                className="w-full accent-rose-500"
              />
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600 dark:text-slate-300">Med Techs Pulled (%)</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400">
                  {surge.medTechsPulledPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={surge.medTechsPulledPct}
                onChange={(e) =>
                  setReadinessSurge((s) => ({
                    ...s,
                    medTechsPulledPct: Number(e.target.value),
                  }))
                }
                className="w-full accent-indigo-500"
              />
            </div>
          </div>

          {/* Backlog & Recovery Calculator Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3">
              <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between">
                <span>Slots Displaced</span>
                <ShieldAlert className="w-3.5 h-3.5" />
              </div>
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1">
                {surgeImpact.slotsDisplaced}
                <span className="text-xs font-normal ml-1">appts</span>
              </div>
              <div className="text-[10px] text-rose-700/80 dark:text-rose-300/80">
                {surgeImpact.displacedSharePct}% of weekly bookable supply
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-white dark:bg-slate-900 p-3">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center justify-between">
                <span>Peak Acute Wait</span>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {surgeImpact.projectedPeakAcuteWaitDays}
                <span className="text-xs font-normal text-slate-500 ml-1">days</span>
              </div>
              <div className="text-[10px] text-slate-500">Target &le; 1.0d (24h)</div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
              <div className="text-[11px] font-semibold text-slate-500">
                Peak Routine / Wellness
              </div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white mt-1.5 font-mono">
                {surgeImpact.projectedPeakRoutineWaitDays}d{' '}
                <span className="text-slate-400 font-normal">/</span>{' '}
                {surgeImpact.projectedPeakWellnessWaitDays}d
              </div>
              <div className="text-[10px] text-slate-500">Routine / Wellness peak</div>
            </div>

            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3">
              <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-between">
                <span>Recovery Window</span>
                <CalendarClock className="w-3.5 h-3.5" />
              </div>
              <div className="text-2xl font-extrabold text-sky-700 dark:text-sky-300 mt-1">
                {surgeImpact.estimatedRecoveryDays}
                <span className="text-xs font-normal ml-1">business days</span>
              </div>
              <div className="text-[10px] text-sky-700/80 dark:text-sky-300/80">
                ~{surgeImpact.dailyRecaptureRateSlots} slots/day recapture rate
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
