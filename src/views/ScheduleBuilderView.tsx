import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Link2,
  Paintbrush,
  Phone,
  Redo2,
  ShieldAlert,
  Undo2,
  Users,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import {
  ALL_SLOT_TYPES,
  EXTENDED_DAYS,
  EXTENDED_TIME_BLOCKS,
  STANDARD_DAYS,
  STANDARD_TIME_BLOCKS,
  VISIT_MODALITIES,
  isBookableSlotType,
} from '../data/dhaConfig';
import { filterProvidersByScope } from '../engine/analytics';
import { DayOfWeek, SlotType, VisitModality } from '../types/mhs';
import { CsvImporterModal } from '../components/CsvImporterModal';
import { ReadinessSurgePanel } from '../components/ReadinessSurgePanel';

export const ScheduleBuilderView: React.FC = () => {
  const {
    state,
    beginBatchEdit,
    updateSlotType,
    cloneProviderTemplate,
    updateProviderPairing,
    toggleExtendedHours,
    convertOverflowToVirtual,
    canUndo,
    canRedo,
    undo,
    redo,
    providerDuty,
    providerCognitiveLoad,
    examRoomCollisions,
  } = useMhs();

  const filteredProviders = useMemo(
    () =>
      filterProvidersByScope(
        state.providers,
        state.selectedBranch,
        state.selectedClinic
      ),
    [state.providers, state.selectedBranch, state.selectedClinic]
  );

  const [selectedProviderId, setSelectedProviderId] = useState<string>(
    () => filteredProviders[0]?.id ?? state.providers[0]?.id ?? ''
  );
  const [viewMode, setViewMode] = useState<'single' | 'team'>('single');
  const [activeBrush, setActiveBrush] = useState<SlotType>('Acute');
  const [activeModality, setActiveModality] = useState<VisitModality>('In-Person');
  const [isPainting, setIsPainting] = useState(false);

  // Modals & Toasts
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloneScope, setCloneScope] = useState<'single' | 'clinic'>('single');
  const [cloneTargetId, setCloneTargetId] = useState<string>('');
  const [preserveTdyLeave, setPreserveTdyLeave] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const currentProvider =
    filteredProviders.find((p) => p.id === selectedProviderId) ?? filteredProviders[0];

  // Stop drag-painting when mouse is released anywhere
  useEffect(() => {
    const handleMouseUp = () => setIsPainting(false);
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Keyboard shortcuts for Undo / Redo
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          if (canRedo) {
            e.preventDefault();
            redo();
          }
        } else if (canUndo) {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && canRedo) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canUndo, canRedo, undo, redo]);

  const availableTechs = useMemo(
    () => state.providers.filter((p) => p.active && p.role === 'Med Tech'),
    [state.providers]
  );

  const days: DayOfWeek[] = state.showExtendedHours ? EXTENDED_DAYS : STANDARD_DAYS;
  const timeBlocks = state.showExtendedHours ? EXTENDED_TIME_BLOCKS : STANDARD_TIME_BLOCKS;

  const slotMap = useMemo(() => {
    const map = new Map<string, (typeof state.slots)[number]>();
    if (!currentProvider) return map;
    for (const s of state.slots) {
      if (s.week_index === 3 && s.provider_id === currentProvider.id) {
        map.set(`${s.day_of_week}-${s.time_block}`, s);
      }
    }
    return map;
  }, [state.slots, currentProvider]);

  // Lookup map of exam room collisions for the current provider's clinic
  const collisionMap = useMemo(() => {
    const map = new Map<string, (typeof examRoomCollisions)[number]>();
    if (!currentProvider) return map;
    for (const c of examRoomCollisions) {
      if (c.clinic === currentProvider.clinic) {
        map.set(`${c.day}-${c.timeBlock}`, c);
      }
    }
    return map;
  }, [examRoomCollisions, currentProvider]);

  const clinicCollisions = useMemo(
    () =>
      currentProvider
        ? examRoomCollisions.filter((c) => c.clinic === currentProvider.clinic)
        : [],
    [examRoomCollisions, currentProvider]
  );

  const currentDuty = providerDuty.find((d) => d.providerId === currentProvider?.id);
  const currentCognitive = providerCognitiveLoad.find(
    (c) => c.providerId === currentProvider?.id
  );

  const warnings = useMemo(() => {
    const list: { level: 'error' | 'warn'; text: string }[] = [];
    if (!currentProvider || !currentDuty) return list;

    if (
      currentProvider.role !== 'Med Tech' &&
      currentDuty.acuteRatioPct < state.policy.validation.minAcuteRatioPct
    ) {
      list.push({
        level: 'error',
        text: `Acute ratio is ${currentDuty.acuteRatioPct}% (below ${state.policy.validation.minAcuteRatioPct}% minimum needed to absorb same-day urgent demand).`,
      });
    }
    if (
      currentProvider.role !== 'Med Tech' &&
      currentDuty.adminHrs < state.policy.validation.minAdminHoursPerWeek
    ) {
      list.push({
        level: 'warn',
        text: `Burnout Protection Alert: Admin/Charting is ${currentDuty.adminHrs} hrs/wk (below ${state.policy.validation.minAdminHoursPerWeek} hrs/wk floor for charting, AF469/LIMDU & LOD reviews).`,
      });
    }
    if (currentDuty.frozenPct > state.policy.validation.maxFrozenPct) {
      list.push({
        level: 'error',
        text: `Excessive Frozen/Hold Blocks: ${currentDuty.frozenPct}% of template is frozen (cap: ${state.policy.validation.maxFrozenPct}%). Release to Direct Care.`,
      });
    }
    return list;
  }, [currentProvider, currentDuty, state.policy.validation]);

  const pairedTech = availableTechs.find((t) => t.id === currentProvider?.paired_tech_id);
  const pairedTechDuty = providerDuty.find((d) => d.providerId === pairedTech?.id);
  const pairedProvidersSharingTech = pairedTech
    ? state.providers.filter((p) => p.active && p.paired_tech_id === pairedTech.id).length
    : 0;
  const techSupportHrsForProvider =
    pairedTechDuty && pairedProvidersSharingTech > 0
      ? Number((pairedTechDuty.directCareHrs / pairedProvidersSharingTech).toFixed(1))
      : 0;

  const getBranchRoleLabel = (provider: typeof currentProvider) => {
    if (!provider) return '';
    return (
      state.policy.branchConfigs[provider.service_branch]?.roleLabels[provider.role] ??
      provider.role
    );
  };

  const paintCell = (day: DayOfWeek, timeBlock: string, isStartOfDrag: boolean) => {
    if (!currentProvider) return;
    if (isStartOfDrag) {
      beginBatchEdit();
    }
    updateSlotType(currentProvider.id, day, timeBlock, activeBrush, {
      modality: activeModality,
      skipHistory: true,
    });
  };

  const handleConfirmClone = () => {
    if (!currentProvider) return;
    let targetIds: string[] = [];
    if (cloneScope === 'single' && cloneTargetId) {
      targetIds = [cloneTargetId];
    } else if (cloneScope === 'clinic') {
      targetIds = state.providers
        .filter(
          (p) =>
            p.active &&
            p.clinic === currentProvider.clinic &&
            p.id !== currentProvider.id &&
            p.role !== 'Med Tech'
        )
        .map((p) => p.id);
    }

    const count = cloneProviderTemplate(currentProvider.id, targetIds, preserveTdyLeave);
    setCloneModalOpen(false);
    if (count > 0) {
      setBannerMsg(
        `Cloned ${currentProvider.display_name}'s template onto ${count} provider(s)${
          preserveTdyLeave ? ' (existing TDY/Leave blocks preserved)' : ''
        }.`
      );
      setTimeout(() => setBannerMsg(null), 4500);
    }
  };

  const handleResolveCollisions = () => {
    if (!currentProvider) return;
    const n = convertOverflowToVirtual(currentProvider.clinic);
    if (n > 0) {
      setBannerMsg(
        `Converted ${n} overflow In-Person slot(s) in ${currentProvider.clinic} to Video / DHA Connected Health.`
      );
      setTimeout(() => setBannerMsg(null), 4500);
    }
  };

  const renderModalityIcon = (mod?: VisitModality) => {
    if (!mod || mod === 'In-Person') return <Building2 className="w-2.5 h-2.5 opacity-60" />;
    if (mod === 'Video / DHA Connected Health')
      return <Video className="w-2.5 h-2.5 text-indigo-500" />;
    return <Phone className="w-2.5 h-2.5 text-teal-500" />;
  };

  const brushIsBookable = isBookableSlotType(activeBrush);

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Visual Weekly Schedule &amp; Template Builder
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click or <strong>click-and-drag</strong> across cells to paint blocks rapidly. Supports Undo/Redo, Template Cloning, and Discern CSV import.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Undo / Redo */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="px-2.5 py-1.5 text-xs font-semibold rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 inline-flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              className="px-2.5 py-1.5 text-xs font-semibold rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 inline-flex items-center gap-1"
            >
              <Redo2 className="w-3.5 h-3.5" /> Redo
            </button>
          </div>

          {/* Clone Template */}
          <button
            onClick={() => {
              const firstOther = state.providers.find(
                (p) => p.active && p.id !== currentProvider?.id
              );
              setCloneTargetId(firstOther?.id ?? '');
              setCloneModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5 text-sky-500" /> Clone Template
          </button>

          {/* Discern CSV Importer */}
          <button
            onClick={() => setCsvModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Import Discern CSV
          </button>

          {/* View Switcher */}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              onClick={() => setViewMode('single')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                viewMode === 'single'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              onClick={() => setViewMode('team')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                viewMode === 'team'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Team
            </button>
          </div>

          <button
            onClick={toggleExtendedHours}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              state.showExtendedHours
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {state.showExtendedHours ? 'Ext / Sat ON' : 'Mon–Fri'}
          </button>
        </div>
      </div>

      {/* Mass-Event & Readiness Surge Mode */}
      <ReadinessSurgePanel />

      {bannerMsg && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {bannerMsg}
          </span>
          <button onClick={() => setBannerMsg(null)} className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {viewMode === 'team' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Full Team Capacity &amp; Role-Aware Pairing Overview ({filteredProviders.length} Staff)
            </h2>
            <span className="text-xs text-slate-500">Click any provider row to edit their grid</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5">Provider / Staff</th>
                  <th className="px-4 py-2.5">Branch &amp; Role</th>
                  <th className="px-4 py-2.5">Paired Med Tech</th>
                  <th className="px-4 py-2.5 text-right">Direct Care</th>
                  <th className="px-4 py-2.5 text-right">Admin</th>
                  <th className="px-4 py-2.5 text-right">Mil Duty/TDY</th>
                  <th className="px-4 py-2.5 text-right">Frozen %</th>
                  <th className="px-4 py-2.5 text-right">Acute %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredProviders.map((p) => {
                  const d = providerDuty.find((row) => row.providerId === p.id);
                  const tech = state.providers.find((t) => t.id === p.paired_tech_id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedProviderId(p.id);
                        setViewMode('single');
                      }}
                      className="hover:bg-sky-500/5 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {p.display_name}
                        <div className="text-[11px] font-normal text-slate-500">{p.clinic}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        <span className="font-medium">{p.service_branch}</span>
                        <div className="text-[11px] text-slate-500">{getBranchRoleLabel(p)}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {p.role === 'Med Tech' ? (
                          <span className="text-teal-600 dark:text-teal-400 font-medium">
                            Support Role
                          </span>
                        ) : tech ? (
                          <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                            <Link2 className="w-3 h-3" /> {tech.display_name}
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">Unpaired</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-sky-600 dark:text-sky-400">
                        {d?.directCareHrs ?? 0}h
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-slate-300">
                        {d?.adminHrs ?? 0}h
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-600 dark:text-slate-400">
                        {((d?.readinessHrs ?? 0) + (d?.tdyLeaveHrs ?? 0)).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        <span
                          className={
                            (d?.frozenPct ?? 0) > state.policy.validation.maxFrozenPct
                              ? 'text-rose-500 font-bold'
                              : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {d?.frozenPct ?? 0}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {p.role === 'Med Tech' ? (
                          '—'
                        ) : (
                          <span
                            className={
                              (d?.acuteRatioPct ?? 0) < state.policy.validation.minAcuteRatioPct
                                ? 'text-amber-500 font-bold'
                                : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            }
                          >
                            {d?.acuteRatioPct ?? 0}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Provider Selector + Role-Aware Pairing Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Active Provider / Staff Template
              </label>
              <select
                value={currentProvider?.id ?? ''}
                onChange={(e) => setSelectedProviderId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {filteredProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name} — {p.clinic} ({p.service_branch})
                  </option>
                ))}
              </select>
              {currentProvider && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-medium text-slate-700 dark:text-slate-200">
                    {getBranchRoleLabel(currentProvider)}
                  </span>
                  <span>·</span>
                  <span>
                    Exam Rooms:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {state.policy.clinicConfigs[currentProvider.clinic]?.usableExamRooms ?? 2}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    <Link2 className="w-3.5 h-3.5 text-teal-500" />
                    Role-Aware Med Tech / Medic / Corpsman Pairing
                  </label>
                  {currentProvider?.role === 'Med Tech' ? (
                    <div className="text-xs text-teal-600 dark:text-teal-400 font-medium py-1.5">
                      Supporting Med Tech / Corpsman providing intake, vitals, triage &amp; immunizations.
                    </div>
                  ) : (
                    <select
                      value={currentProvider?.paired_tech_id ?? ''}
                      onChange={(e) =>
                        currentProvider &&
                        updateProviderPairing(currentProvider.id, e.target.value || undefined)
                      }
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="">— Unpaired (No dedicated Med Tech support) —</option>
                      {availableTechs.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.display_name} ({t.service_branch} · {t.branch_code})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {currentProvider?.role !== 'Med Tech' && (
                  <div className="sm:w-52 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs">
                    <div className="text-[11px] text-slate-500">Tech Intake Relief</div>
                    {pairedTech ? (
                      <>
                        <div className="font-bold text-teal-600 dark:text-teal-400 mt-0.5">
                          {techSupportHrsForProvider} hrs/wk shared
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Est. +14% face-to-face throughput
                        </div>
                      </>
                    ) : (
                      <div className="font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                        0 hrs/wk (Bottleneck risk)
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Live Clinician Burnout & Cognitive Load Strip */}
              {currentCognitive && (
                <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Brain className="w-3.5 h-3.5 text-rose-500" />
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Cognitive Load:
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        currentCognitive.status === 'Sustainable'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : currentCognitive.status === 'Elevated'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {currentCognitive.status}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Daily Index: <strong>{currentCognitive.avgDailyCognitiveLoad}</strong> · Max Streak:{' '}
                    <strong>{currentCognitive.maxHighIntensityStreak}</strong> · Admin Buffer:{' '}
                    <strong>{currentCognitive.adminBufferRatioPct}%</strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Physical Exam Room Collision Alert Banner */}
          {clinicCollisions.length > 0 && currentProvider && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-800 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    Physical Exam Room Collision ({currentProvider.clinic}):{' '}
                    {clinicCollisions.length} time block(s) exceed{' '}
                    {state.policy.clinicConfigs[currentProvider.clinic]?.usableExamRooms} usable exam rooms
                  </div>
                  <div className="opacity-90 mt-0.5">
                    Cells marked with a red ring below have simultaneous In-Person providers exceeding room count. Convert overflow slots to Video/Telephone or stagger start times.
                  </div>
                </div>
              </div>
              <button
                onClick={handleResolveCollisions}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm"
              >
                <Wrench className="w-3.5 h-3.5" /> Convert Overflow &rarr; Video
              </button>
            </div>
          )}

          {/* Real-Time Template Validation Warnings */}
          {warnings.length > 0 ? (
            <div className="space-y-2">
              {warnings.map((w, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    w.level === 'error'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {w.level === 'error' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{w.text}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Template passes all DHA guardrails (Acute ratio, Burnout Admin floor, and Frozen slot cap).
              </span>
            </div>
          )}

          {/* Block-Painting Brush + Modality Toolbar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Paintbrush className="w-3.5 h-3.5 text-sky-500" />
                Drag-to-Paint Brush:{' '}
                <span className="text-sky-600 dark:text-sky-400">{activeBrush}</span>
                {brushIsBookable && (
                  <span className="text-[11px] font-normal text-slate-500">
                    ({activeModality})
                  </span>
                )}
              </div>

              {/* Modality Toggle for Bookable Slots */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Modality:
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
                  {VISIT_MODALITIES.map((mod) => {
                    const active = activeModality === mod;
                    const short =
                      mod === 'In-Person'
                        ? 'In-Person'
                        : mod === 'Telephone'
                        ? 'Phone'
                        : 'Video (DHA)';
                    return (
                      <button
                        key={mod}
                        disabled={!brushIsBookable}
                        onClick={() => setActiveModality(mod)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        {renderModalityIcon(mod)}
                        {short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALL_SLOT_TYPES.map((type) => {
                const cfg = state.policy.slotConfigs[type];
                const isSelected = activeBrush === type;
                const isBookable = isBookableSlotType(type);
                return (
                  <button
                    key={type}
                    onClick={() => setActiveBrush(type)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'ring-2 ring-sky-500 border-sky-500 bg-sky-500/10 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: cfg.colorHex }}
                    />
                    <span>{cfg.shortLabel}</span>
                    <span className="text-[10px] font-mono opacity-70">
                      {cfg.defaultDurationMin}m
                    </span>
                    {!isBookable && (
                      <span className="text-[9px] uppercase px-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        Duty
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Drag-to-Paint Weekly Grid */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm select-none">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <th className="w-20 px-3 py-2.5 text-left font-mono text-slate-500 dark:text-slate-400">
                      Time
                    </th>
                    {days.map((d) => (
                      <th
                        key={d}
                        className="px-2 py-2.5 text-center font-semibold text-slate-700 dark:text-slate-200 min-w-[135px]"
                      >
                        {d}
                        {d === 'Sat' && (
                          <span className="ml-1 text-[10px] text-indigo-500">(Ext)</span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {timeBlocks.map((tb) => (
                    <tr key={tb}>
                      <td className="px-3 py-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-950/40">
                        {tb}
                      </td>
                      {days.map((day) => {
                        const slot = slotMap.get(`${day}-${tb}`);
                        const cfg = slot ? state.policy.slotConfigs[slot.appt_type] : null;
                        const collision = collisionMap.get(`${day}-${tb}`);
                        const isCollidingCell =
                          Boolean(collision) &&
                          slot &&
                          isBookableSlotType(slot.appt_type) &&
                          (slot.modality ?? 'In-Person') === 'In-Person' &&
                          currentProvider?.role !== 'Med Tech';

                        return (
                          <td key={`${day}-${tb}`} className="p-1">
                            <div
                              role="button"
                              tabIndex={0}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setIsPainting(true);
                                paintCell(day, tb, true);
                              }}
                              onMouseEnter={() => {
                                if (isPainting) {
                                  paintCell(day, tb, false);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  paintCell(day, tb, true);
                                }
                              }}
                              title={
                                isCollidingCell && collision
                                  ? `EXAM ROOM COLLISION: ${collision.inPersonCount} In-Person providers vs ${collision.usableExamRooms} exam rooms (${collision.providerNames.join(', ')}). Switch to Video/Telephone!`
                                  : slot
                                  ? `${slot.appt_type} (${slot.duration_min}m)${
                                      slot.modality ? ` · ${slot.modality}` : ''
                                    } · Click or drag to paint ${activeBrush}`
                                  : `Empty block — Click or drag to paint ${activeBrush}`
                              }
                              className={`w-full text-left rounded-md px-2 py-1.5 cursor-crosshair transition-all ${
                                isCollidingCell
                                  ? 'ring-2 ring-rose-500 shadow-sm'
                                  : 'hover:ring-2 hover:ring-sky-400/70'
                              }`}
                              style={
                                cfg
                                  ? {
                                      backgroundColor: `${cfg.colorHex}20`,
                                      borderLeft: `3px solid ${cfg.colorHex}`,
                                    }
                                  : {
                                      backgroundColor: 'transparent',
                                      border: '1px dashed rgba(148,163,184,0.35)',
                                    }
                              }
                            >
                              {slot && cfg ? (
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold text-[11px] text-slate-900 dark:text-slate-100 truncate">
                                    {cfg.shortLabel}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-600 dark:text-slate-400 shrink-0">
                                    {isCollidingCell && (
                                      <AlertTriangle className="w-3 h-3 text-rose-500" />
                                    )}
                                    {cfg.isBookable && renderModalityIcon(slot.modality)}
                                    {slot.duration_min}m
                                  </span>
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 text-center py-0.5">
                                  + Paint
                                </div>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Clone Template Modal */}
      {cloneModalOpen && currentProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Copy className="w-4 h-4 text-sky-500" />
                Clone Weekly Template
              </h3>
              <button
                onClick={() => setCloneModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Source Template:</span>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {currentProvider.display_name} ({currentProvider.clinic})
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  Target Destination
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setCloneScope('single')}
                    className={`py-2 px-3 rounded-lg border font-semibold ${
                      cloneScope === 'single'
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Single Provider
                  </button>
                  <button
                    onClick={() => setCloneScope('clinic')}
                    className={`py-2 px-3 rounded-lg border font-semibold ${
                      cloneScope === 'clinic'
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Entire {currentProvider.clinic} Team
                  </button>
                </div>

                {cloneScope === 'single' && (
                  <select
                    value={cloneTargetId}
                    onChange={(e) => setCloneTargetId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {state.providers
                      .filter((p) => p.active && p.id !== currentProvider.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.display_name} — {p.clinic} ({p.role})
                        </option>
                      ))}
                  </select>
                )}
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preserveTdyLeave}
                  onChange={(e) => setPreserveTdyLeave(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Preserve existing <strong>TDY / Leave</strong> blocks on target schedule(s)
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70">
              <button
                onClick={() => setCloneModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClone}
                className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                Clone Template
              </button>
            </div>
          </div>
        </div>
      )}

      <CsvImporterModal open={csvModalOpen} onClose={() => setCsvModalOpen(false)} />
    </div>
  );
};
