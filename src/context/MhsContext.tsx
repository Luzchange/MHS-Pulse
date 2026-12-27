import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveView,
  AnonymizedSlot,
  AppState,
  AuditFinding,
  BranchFilter,
  ClinicName,
  ClinicScope,
  DataHygieneSummary,
  DayOfWeek,
  FeedbackCategory,
  FeedbackItem,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackUserRole,
  ModalityFilter,
  PolicyConfig,
  ReadinessSurgeConfig,
  SlotStatus,
  SlotType,
  VisitModality,
} from '../types/mhs';
import {
  DEFAULT_POLICY,
  getModalityAdjustedDuration,
  isBookableSlotType,
} from '../data/dhaConfig';
import {
  generateSeedSlots,
  SEED_FACILITY_NAME,
  SEED_FEEDBACK_ITEMS,
  SEED_PROVIDERS,
} from '../data/seedData';
import {
  computeClinicHeatmap,
  computeExamRoomCollisions,
  computeKpis,
  computeLobbyWaitCascade,
  computeModalityStats,
  computeProviderCognitiveLoad,
  computeProviderDutyBreakdown,
  computeSupplyDemand,
  computeTnaMetrics,
  computeTricareLeakage,
  computeWeeklyWaitTrend,
} from '../engine/analytics';
import { computeReadinessSurgeImpact } from '../engine/surgeEngine';
import { generateAuditFindings } from '../engine/auditEngine';

const STORAGE_KEY = 'mhs_pulse_state_v3';
const MAX_HISTORY = 30;

function createInitialState(): AppState {
  return {
    version: 3,
    facilityName: SEED_FACILITY_NAME,
    selectedBranch: 'Joint MTF',
    selectedClinic: 'Entire MTF / Wing',
    selectedModality: 'All Modalities',
    activeView: 'dashboard',
    darkMode: true,
    showExtendedHours: false,
    lobbyOverrunVarianceMin: 4,
    readinessSurge: {
      active: false,
      preset: 'none',
      durationDays: 2,
      providersPulledPct: 15,
      medTechsPulledPct: 75,
    },
    dataHygiene: {
      scorePct: 98,
      totalRows: 880,
      cleanRows: 862,
      warningRows: 18,
      quarantinedRows: 0,
      sourceLabel: 'Baseline Synthetic Joint MTF Seed',
      auditedAt: new Date().toISOString(),
    },
    feedbackItems: SEED_FEEDBACK_ITEMS,
    providers: SEED_PROVIDERS,
    slots: generateSeedSlots(SEED_PROVIDERS),
    policy: DEFAULT_POLICY,
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      parsed.version !== 3 ||
      !Array.isArray(parsed.providers) ||
      !Array.isArray(parsed.slots) ||
      !parsed.policy?.cognitiveWeights
    ) {
      return createInitialState();
    }
    return {
      ...parsed,
      feedbackItems: Array.isArray(parsed.feedbackItems)
        ? parsed.feedbackItems
        : SEED_FEEDBACK_ITEMS,
    };
  } catch {
    return createInitialState();
  }
}

interface MhsContextValue {
  state: AppState;
  setActiveView: (view: ActiveView) => void;
  setSelectedBranch: (branch: BranchFilter) => void;
  setSelectedClinic: (clinic: ClinicScope) => void;
  setSelectedModality: (modality: ModalityFilter) => void;
  toggleDarkMode: () => void;
  toggleExtendedHours: () => void;
  toggleEnhancedRoutine: () => void;
  toggleEnhancedWellness: () => void;
  setLobbyOverrunVarianceMin: (min: number) => void;
  setReadinessSurge: (updater: ReadinessSurgeConfig | ((prev: ReadinessSurgeConfig) => ReadinessSurgeConfig)) => void;
  clearReadinessSurge: () => void;
  setDataHygiene: (summary: DataHygieneSummary) => void;
  addFeedbackItem: (input: {
    title: string;
    description: string;
    category: FeedbackCategory;
    serviceBranchMtf: string;
    userRole: FeedbackUserRole;
    priority: FeedbackPriority;
  }) => void;
  toggleFeedbackUpvote: (id: string) => void;
  updateFeedbackStatus: (id: string, status: FeedbackStatus) => void;
  exportFeedbackJson: () => string;
  exportFeedbackCsv: () => string;
  // Schedule mutations & Undo/Redo
  beginBatchEdit: () => void;
  updateSlotType: (
    providerId: string,
    day: DayOfWeek,
    timeBlock: string,
    newType: SlotType,
    options?: {
      modality?: VisitModality;
      dutyDetail?: string;
      skipHistory?: boolean;
    }
  ) => void;
  cloneProviderTemplate: (
    sourceProviderId: string,
    targetProviderIds: string[],
    preserveTdyLeave: boolean
  ) => number;
  importAnonymizedCsvSlots: (
    importedSlots: AnonymizedSlot[],
    mode: 'replace' | 'append'
  ) => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  // Provider & Policy
  updateProviderPairing: (providerId: string, techId: string | undefined) => void;
  toggleProviderActive: (providerId: string) => void;
  updatePolicy: (updater: (prev: PolicyConfig) => PolicyConfig) => void;
  applyAuditAutoFix: (finding: AuditFinding) => void;
  convertOverflowToVirtual: (clinic?: ClinicName) => number;
  resetToBaseline: () => void;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
  exportStateJson: () => string;
  exportScheduleCsv: () => string;
  // Derived analytics
  kpis: ReturnType<typeof computeKpis>;
  tnaMetrics: ReturnType<typeof computeTnaMetrics>;
  weeklyTrend: ReturnType<typeof computeWeeklyWaitTrend>;
  supplyDemand: ReturnType<typeof computeSupplyDemand>;
  providerDuty: ReturnType<typeof computeProviderDutyBreakdown>;
  modalityStats: ReturnType<typeof computeModalityStats>;
  examRoomCollisions: ReturnType<typeof computeExamRoomCollisions>;
  clinicHeatmap: ReturnType<typeof computeClinicHeatmap>;
  tricareLeakage: ReturnType<typeof computeTricareLeakage>;
  providerCognitiveLoad: ReturnType<typeof computeProviderCognitiveLoad>;
  lobbyWaitCascade: ReturnType<typeof computeLobbyWaitCascade>;
  surgeImpact: ReturnType<typeof computeReadinessSurgeImpact>;
  auditFindings: AuditFinding[];
}

const MhsContext = createContext<MhsContextValue | null>(null);

export const MhsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadState);
  const [pastSlots, setPastSlots] = useState<AnonymizedSlot[][]>([]);
  const [futureSlots, setFutureSlots] = useState<AnonymizedSlot[][]>([]);
  const latestSlotsRef = useRef<AnonymizedSlot[]>(state.slots);
  latestSlotsRef.current = state.slots;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.darkMode]);

  const pushHistory = (snapshot: AnonymizedSlot[]) => {
    setPastSlots((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snapshot]);
    setFutureSlots([]);
  };

  const beginBatchEdit = () => {
    pushHistory(latestSlotsRef.current);
  };

  const undo = () => {
    setPastSlots((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setFutureSlots((f) => [latestSlotsRef.current, ...f.slice(0, MAX_HISTORY - 1)]);
      setState((s) => ({ ...s, slots: previous }));
      return prev.slice(0, -1);
    });
  };

  const redo = () => {
    setFutureSlots((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setPastSlots((p) => [...p.slice(-(MAX_HISTORY - 1)), latestSlotsRef.current]);
      setState((s) => ({ ...s, slots: next }));
      return prev.slice(1);
    });
  };

  const setActiveView = (activeView: ActiveView) =>
    setState((s) => ({ ...s, activeView }));

  const setSelectedBranch = (selectedBranch: BranchFilter) =>
    setState((s) => ({ ...s, selectedBranch }));

  const setSelectedClinic = (selectedClinic: ClinicScope) =>
    setState((s) => ({ ...s, selectedClinic }));

  const setSelectedModality = (selectedModality: ModalityFilter) =>
    setState((s) => ({ ...s, selectedModality }));

  const toggleDarkMode = () =>
    setState((s) => ({ ...s, darkMode: !s.darkMode }));

  const toggleExtendedHours = () =>
    setState((s) => ({ ...s, showExtendedHours: !s.showExtendedHours }));

  const toggleEnhancedRoutine = () =>
    setState((s) => ({
      ...s,
      policy: {
        ...s.policy,
        enhancedRoutineGoal: !s.policy.enhancedRoutineGoal,
      },
    }));

  const toggleEnhancedWellness = () =>
    setState((s) => ({
      ...s,
      policy: {
        ...s.policy,
        enhancedWellnessGoal: !s.policy.enhancedWellnessGoal,
      },
    }));

  const setLobbyOverrunVarianceMin = (min: number) =>
    setState((s) => ({
      ...s,
      lobbyOverrunVarianceMin: Math.max(0, Math.min(10, min)),
    }));

  const setReadinessSurge = (
    updater: ReadinessSurgeConfig | ((prev: ReadinessSurgeConfig) => ReadinessSurgeConfig)
  ) =>
    setState((s) => ({
      ...s,
      readinessSurge:
        typeof updater === 'function' ? updater(s.readinessSurge) : updater,
    }));

  const clearReadinessSurge = () =>
    setState((s) => ({
      ...s,
      readinessSurge: {
        ...s.readinessSurge,
        active: false,
        preset: 'none',
      },
    }));

  const setDataHygiene = (dataHygiene: DataHygieneSummary) =>
    setState((s) => ({ ...s, dataHygiene }));

  const addFeedbackItem = (input: {
    title: string;
    description: string;
    category: FeedbackCategory;
    serviceBranchMtf: string;
    userRole: FeedbackUserRole;
    priority: FeedbackPriority;
  }) => {
    const newItem: FeedbackItem = {
      id: `fb-${Date.now()}`,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      serviceBranchMtf: input.serviceBranchMtf.trim() || 'Joint MTF',
      userRole: input.userRole,
      priority: input.priority,
      status: 'New',
      votes: 1,
      hasUpvoted: true,
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      feedbackItems: [newItem, ...s.feedbackItems],
    }));
  };

  const toggleFeedbackUpvote = (id: string) => {
    setState((s) => ({
      ...s,
      feedbackItems: s.feedbackItems.map((item) => {
        if (item.id !== id) return item;
        const nextUpvoted = !item.hasUpvoted;
        return {
          ...item,
          hasUpvoted: nextUpvoted,
          votes: Math.max(0, item.votes + (nextUpvoted ? 1 : -1)),
        };
      }),
    }));
  };

  const updateFeedbackStatus = (id: string, status: FeedbackStatus) => {
    setState((s) => ({
      ...s,
      feedbackItems: s.feedbackItems.map((item) =>
        item.id === id ? { ...item, status } : item
      ),
    }));
  };

  const exportFeedbackJson = () => JSON.stringify(state.feedbackItems, null, 2);

  const exportFeedbackCsv = () => {
    const headers = [
      'id',
      'title',
      'category',
      'service_branch_mtf',
      'user_role',
      'priority',
      'status',
      'votes',
      'created_at',
      'description',
    ];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = state.feedbackItems.map((f) =>
      [
        f.id,
        esc(f.title),
        esc(f.category),
        esc(f.serviceBranchMtf),
        esc(f.userRole),
        esc(f.priority),
        esc(f.status),
        f.votes,
        f.createdAt,
        esc(f.description),
      ].join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  };

  const updateSlotType = (
    providerId: string,
    day: DayOfWeek,
    timeBlock: string,
    newType: SlotType,
    options?: {
      modality?: VisitModality;
      dutyDetail?: string;
      skipHistory?: boolean;
    }
  ) => {
    if (!options?.skipHistory) {
      pushHistory(latestSlotsRef.current);
    }

    setState((prev) => {
      const cfg = prev.policy.slotConfigs[newType];
      const isBookable = isBookableSlotType(newType);
      const modality: VisitModality | undefined = isBookable
        ? options?.modality ?? 'In-Person'
        : undefined;
      const durationMin = isBookable
        ? getModalityAdjustedDuration(cfg.defaultDurationMin, modality)
        : cfg.defaultDurationMin;

      const existingIdx = prev.slots.findIndex(
        (s) =>
          s.week_index === 3 &&
          s.provider_id === providerId &&
          s.day_of_week === day &&
          s.time_block === timeBlock
      );

      if (existingIdx >= 0) {
        const curr = prev.slots[existingIdx];
        if (
          curr.appt_type === newType &&
          curr.modality === modality &&
          curr.duration_min === durationMin
        ) {
          return prev;
        }
        const updated = [...prev.slots];
        updated[existingIdx] = {
          ...curr,
          appt_type: newType,
          modality,
          duration_min: durationMin,
          status: isBookable ? (curr.status === 'blocked' ? 'open' : curr.status) : 'blocked',
          days_waited: isBookable ? curr.days_waited || 0.8 : 0,
          duty_detail: isBookable ? undefined : options?.dutyDetail ?? curr.duty_detail,
        };
        return { ...prev, slots: updated };
      }

      const provider = prev.providers.find((p) => p.id === providerId);
      if (!provider) return prev;
      const newSlot: AnonymizedSlot = {
        slot_id: `SLT-W4-EXT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        service_branch: provider.service_branch,
        provider_id: provider.id,
        provider_role: provider.role,
        clinic: provider.clinic,
        appt_type: newType,
        modality,
        duration_min: durationMin,
        days_waited: isBookable ? 0.5 : 0,
        status: isBookable ? 'open' : 'blocked',
        week_index: 3,
        day_of_week: day,
        time_block: timeBlock,
        duty_detail: isBookable ? undefined : options?.dutyDetail,
      };
      return { ...prev, slots: [...prev.slots, newSlot] };
    });
  };

  const cloneProviderTemplate = (
    sourceProviderId: string,
    targetProviderIds: string[],
    preserveTdyLeave: boolean
  ): number => {
    const validTargets = targetProviderIds.filter((id) => id !== sourceProviderId);
    if (validTargets.length === 0) return 0;

    pushHistory(latestSlotsRef.current);

    let clonedCount = 0;
    setState((prev) => {
      const sourceSlots = prev.slots.filter(
        (s) => s.week_index === 3 && s.provider_id === sourceProviderId
      );
      const sourceMap = new Map(
        sourceSlots.map((s) => [`${s.day_of_week}|${s.time_block}`, s])
      );
      const targetSet = new Set(validTargets);

      const updated = prev.slots.map((slot) => {
        if (slot.week_index !== 3 || !targetSet.has(slot.provider_id)) return slot;
        if (preserveTdyLeave && slot.appt_type === 'TDY/Leave') return slot;

        const src = sourceMap.get(`${slot.day_of_week}|${slot.time_block}`);
        if (!src) return slot;
        clonedCount++;
        const isBookable = isBookableSlotType(src.appt_type);
        const nextStatus: SlotStatus = isBookable
          ? slot.status === 'blocked'
            ? 'open'
            : slot.status
          : 'blocked';
        return {
          ...slot,
          appt_type: src.appt_type,
          modality: src.modality,
          duration_min: src.duration_min,
          status: nextStatus,
          days_waited: isBookable ? slot.days_waited || 0.8 : 0,
          duty_detail: src.duty_detail,
        };
      });

      return { ...prev, slots: updated };
    });

    return validTargets.length;
  };

  const importAnonymizedCsvSlots = (
    importedSlots: AnonymizedSlot[],
    mode: 'replace' | 'append'
  ) => {
    if (importedSlots.length === 0) return;
    pushHistory(latestSlotsRef.current);

    setState((prev) => {
      if (mode === 'replace') {
        const historical = prev.slots.filter((s) => s.week_index !== 3);
        return { ...prev, slots: [...historical, ...importedSlots] };
      }
      return { ...prev, slots: [...prev.slots, ...importedSlots] };
    });
  };

  const convertOverflowToVirtual = (clinic?: ClinicName): number => {
    const collisions = computeExamRoomCollisions(
      latestSlotsRef.current,
      state.providers,
      state.selectedBranch,
      state.policy,
      clinic ?? state.selectedClinic
    );
    if (collisions.length === 0) return 0;

    pushHistory(latestSlotsRef.current);
    let totalConverted = 0;

    setState((prev) => {
      const updated = [...prev.slots];
      for (const col of collisions) {
        let needed = col.overflowCount;
        // Pick overflow providers from the end of the colliding list
        for (let i = updated.length - 1; i >= 0 && needed > 0; i--) {
          const s = updated[i];
          if (
            s.week_index === 3 &&
            s.clinic === col.clinic &&
            s.day_of_week === col.day &&
            s.time_block === col.timeBlock &&
            isBookableSlotType(s.appt_type) &&
            s.provider_role !== 'Med Tech' &&
            (s.modality ?? 'In-Person') === 'In-Person'
          ) {
            const baseDur = prev.policy.slotConfigs[s.appt_type].defaultDurationMin;
            updated[i] = {
              ...s,
              modality: 'Video / DHA Connected Health',
              duration_min: getModalityAdjustedDuration(baseDur, 'Video / DHA Connected Health'),
            };
            needed--;
            totalConverted++;
          }
        }
      }
      return { ...prev, slots: updated };
    });

    return totalConverted;
  };

  const updateProviderPairing = (providerId: string, techId: string | undefined) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === providerId ? { ...p, paired_tech_id: techId || undefined } : p
      ),
    }));
  };

  const toggleProviderActive = (providerId: string) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === providerId ? { ...p, active: !p.active } : p
      ),
    }));
  };

  const updatePolicy = (updater: (prev: PolicyConfig) => PolicyConfig) => {
    setState((prev) => {
      const nextPolicy = updater(prev.policy);
      const syncedSlots = prev.slots.map((slot) => {
        if (slot.week_index !== 3) return slot;
        const cfg = nextPolicy.slotConfigs[slot.appt_type];
        if (!cfg) return slot;
        const dur = cfg.isBookable
          ? getModalityAdjustedDuration(cfg.defaultDurationMin, slot.modality)
          : cfg.defaultDurationMin;
        return { ...slot, duration_min: dur };
      });
      return { ...prev, policy: nextPolicy, slots: syncedSlots };
    });
  };

  const applyAuditAutoFix = (finding: AuditFinding) => {
    if (!finding.canAutoFix || !finding.autoFixType) return;

    if (finding.autoFixType === 'CONVERT_OVERFLOW_TO_VIRTUAL') {
      convertOverflowToVirtual(finding.clinic);
      return;
    }

    pushHistory(latestSlotsRef.current);

    setState((prev) => {
      const updated = [...prev.slots];
      const acuteDur = prev.policy.slotConfigs.Acute.defaultDurationMin;
      const adminDur = prev.policy.slotConfigs['Admin/Charting'].defaultDurationMin;

      if (finding.autoFixType === 'CONVERT_FROZEN_TO_ACUTE' && finding.providerId) {
        let converted = 0;
        for (let i = 0; i < updated.length && converted < 4; i++) {
          const s = updated[i];
          if (
            s.week_index === 3 &&
            s.provider_id === finding.providerId &&
            s.appt_type === 'Frozen/Hold'
          ) {
            updated[i] = {
              ...s,
              appt_type: 'Acute',
              modality: 'In-Person',
              duration_min: acuteDur,
              status: 'open',
              days_waited: 0.5,
              duty_detail: undefined,
            };
            converted++;
          }
        }
      } else if (finding.autoFixType === 'CONVERT_WELLNESS_TO_ACUTE') {
        let converted = 0;
        for (let i = 0; i < updated.length && converted < 4; i++) {
          const s = updated[i];
          if (
            s.week_index === 3 &&
            s.appt_type === 'Wellness/PHA' &&
            (prev.selectedBranch === 'Joint MTF' || s.service_branch === prev.selectedBranch) &&
            (prev.selectedClinic === 'Entire MTF / Wing' || s.clinic === prev.selectedClinic)
          ) {
            updated[i] = {
              ...s,
              appt_type: 'Acute',
              modality: s.modality ?? 'In-Person',
              duration_min: getModalityAdjustedDuration(acuteDur, s.modality),
              status: 'open',
              days_waited: 0.6,
            };
            converted++;
          }
        }
      } else if (finding.autoFixType === 'RESTORE_ADMIN_FLOOR' && finding.providerId) {
        let converted = 0;
        for (let i = 0; i < updated.length && converted < 2; i++) {
          const s = updated[i];
          if (
            s.week_index === 3 &&
            s.provider_id === finding.providerId &&
            (s.appt_type === 'Wellness/PHA' || s.appt_type === 'Established/F/U')
          ) {
            updated[i] = {
              ...s,
              appt_type: 'Admin/Charting',
              modality: undefined,
              duration_min: adminDur,
              status: 'blocked',
              days_waited: 0,
              duty_detail: 'Protected Charting / AF469 Review (GPM Auto-Fix)',
            };
            converted++;
          }
        }
      } else if (
        finding.autoFixType === 'INSERT_CATCHUP_BUFFER' &&
        finding.providerId &&
        finding.targetDay &&
        finding.targetTimeBlock
      ) {
        const idx = updated.findIndex(
          (s) =>
            s.week_index === 3 &&
            s.provider_id === finding.providerId &&
            s.day_of_week === finding.targetDay &&
            s.time_block === finding.targetTimeBlock
        );
        if (idx >= 0) {
          updated[idx] = {
            ...updated[idx],
            appt_type: 'Admin/Charting',
            modality: undefined,
            duration_min: 20,
            status: 'blocked',
            days_waited: 0,
            duty_detail: '20m Protected Charting Catch-Up Buffer (Burnout Prevention)',
          };
        }
      }

      return { ...prev, slots: updated };
    });
  };

  const resetToBaseline = () => {
    const fresh = createInitialState();
    setPastSlots([]);
    setFutureSlots([]);
    setState((prev) => ({
      ...fresh,
      darkMode: prev.darkMode,
      activeView: prev.activeView,
    }));
  };

  const importStateJson = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as AppState;
      if (!parsed || !Array.isArray(parsed.providers) || !Array.isArray(parsed.slots) || !parsed.policy) {
        return {
          ok: false,
          error: 'Invalid MHS Pulse JSON schema (missing providers, slots, or policy).',
        };
      }
      setPastSlots([]);
      setFutureSlots([]);
      setState({
        ...createInitialState(),
        ...parsed,
        version: 2,
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Failed to parse JSON.' };
    }
  };

  const exportStateJson = () => JSON.stringify(state, null, 2);

  const exportScheduleCsv = () => {
    const providerMap = new Map(state.providers.map((p) => [p.id, p]));
    const liveSlots = state.slots.filter(
      (s) =>
        s.week_index === 3 &&
        (state.selectedBranch === 'Joint MTF' || s.service_branch === state.selectedBranch) &&
        (state.selectedClinic === 'Entire MTF / Wing' || s.clinic === state.selectedClinic)
    );
    const headers = [
      'slot_id',
      'service_branch',
      'clinic_name',
      'provider_name',
      'provider_role',
      'day_of_week',
      'time_block',
      'appointment_type',
      'modality',
      'duration_min',
      'days_waited',
      'status',
    ];
    const rows = liveSlots.map((s) => {
      const prov = providerMap.get(s.provider_id);
      return [
        s.slot_id,
        s.service_branch,
        `"${s.clinic}"`,
        `"${prov?.display_name ?? s.provider_id}"`,
        s.provider_role,
        s.day_of_week,
        s.time_block,
        `"${s.appt_type}"`,
        `"${s.modality ?? 'N/A'}"`,
        s.duration_min,
        s.days_waited,
        s.status,
      ].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  };

  const kpis = useMemo(
    () =>
      computeKpis(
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

  const tnaMetrics = useMemo(
    () =>
      computeTnaMetrics(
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

  const weeklyTrend = useMemo(
    () =>
      computeWeeklyWaitTrend(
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

  const supplyDemand = useMemo(
    () =>
      computeSupplyDemand(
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

  const providerDuty = useMemo(
    () =>
      computeProviderDutyBreakdown(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic
      ),
    [state.slots, state.providers, state.selectedBranch, state.policy, state.selectedClinic]
  );

  const modalityStats = useMemo(
    () =>
      computeModalityStats(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.selectedClinic
      ),
    [state.slots, state.providers, state.selectedBranch, state.selectedClinic]
  );

  const examRoomCollisions = useMemo(
    () =>
      computeExamRoomCollisions(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic
      ),
    [state.slots, state.providers, state.selectedBranch, state.policy, state.selectedClinic]
  );

  const clinicHeatmap = useMemo(
    () =>
      computeClinicHeatmap(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy
      ),
    [state.slots, state.providers, state.selectedBranch, state.policy]
  );

  const tricareLeakage = useMemo(
    () =>
      computeTricareLeakage(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic
      ),
    [state.slots, state.providers, state.selectedBranch, state.policy, state.selectedClinic]
  );

  const providerCognitiveLoad = useMemo(
    () =>
      computeProviderCognitiveLoad(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic
      ),
    [state.slots, state.providers, state.selectedBranch, state.policy, state.selectedClinic]
  );

  const lobbyWaitCascade = useMemo(
    () =>
      computeLobbyWaitCascade(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic,
        state.lobbyOverrunVarianceMin
      ),
    [
      state.slots,
      state.providers,
      state.selectedBranch,
      state.policy,
      state.selectedClinic,
      state.lobbyOverrunVarianceMin,
    ]
  );

  const surgeImpact = useMemo(
    () =>
      computeReadinessSurgeImpact(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.selectedClinic,
        state.policy,
        state.readinessSurge
      ),
    [
      state.slots,
      state.providers,
      state.selectedBranch,
      state.selectedClinic,
      state.policy,
      state.readinessSurge,
    ]
  );

  const auditFindings = useMemo(
    () =>
      generateAuditFindings(
        state.slots,
        state.providers,
        state.selectedBranch,
        state.policy,
        state.selectedClinic,
        state.lobbyOverrunVarianceMin
      ),
    [
      state.slots,
      state.providers,
      state.selectedBranch,
      state.policy,
      state.selectedClinic,
      state.lobbyOverrunVarianceMin,
    ]
  );

  return (
    <MhsContext.Provider
      value={{
        state,
        setActiveView,
        setSelectedBranch,
        setSelectedClinic,
        setSelectedModality,
        toggleDarkMode,
        toggleExtendedHours,
        toggleEnhancedRoutine,
        toggleEnhancedWellness,
        setLobbyOverrunVarianceMin,
        setReadinessSurge,
        clearReadinessSurge,
        setDataHygiene,
        addFeedbackItem,
        toggleFeedbackUpvote,
        updateFeedbackStatus,
        exportFeedbackJson,
        exportFeedbackCsv,
        beginBatchEdit,
        updateSlotType,
        cloneProviderTemplate,
        importAnonymizedCsvSlots,
        canUndo: pastSlots.length > 0,
        canRedo: futureSlots.length > 0,
        undo,
        redo,
        updateProviderPairing,
        toggleProviderActive,
        updatePolicy,
        applyAuditAutoFix,
        convertOverflowToVirtual,
        resetToBaseline,
        importStateJson,
        exportStateJson,
        exportScheduleCsv,
        kpis,
        tnaMetrics,
        weeklyTrend,
        supplyDemand,
        providerDuty,
        modalityStats,
        examRoomCollisions,
        clinicHeatmap,
        tricareLeakage,
        providerCognitiveLoad,
        lobbyWaitCascade,
        surgeImpact,
        auditFindings,
      }}
    >
      {children}
    </MhsContext.Provider>
  );
};

export function useMhs() {
  const ctx = useContext(MhsContext);
  if (!ctx) throw new Error('useMhs must be used within MhsProvider');
  return ctx;
}
