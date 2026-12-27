import {
  AnonymizedSlot,
  BookableApptType,
  BranchFilter,
  ClinicName,
  ClinicScope,
  CognitiveLoadStatus,
  ComplianceStatus,
  DayOfWeek,
  ModalityFilter,
  PolicyConfig,
  Provider,
  VisitModality,
} from '../types/mhs';
import {
  BOOKABLE_TYPES,
  CLINIC_NAMES,
  STANDARD_DAYS,
  STANDARD_TIME_BLOCKS,
  VISIT_MODALITIES,
  getEffectiveAtcTarget,
  isBookableSlotType,
} from '../data/dhaConfig';

export interface KpiSummary {
  netClinicalHoursPerWeek: number;
  totalBookableSlots: number;
  weightedAvgTimePerPatient: number;
  templateUtilizationPct: number;
  noShowRatePct: number;
  overallAtcCompliancePct: number;
  complianceStatus: ComplianceStatus;
  totalFrozenSlots: number;
  frozenRatioPct: number;
  activeProvidersCount: number;
  activeMedTechsCount: number;
  virtualSharePct: number;
  avgLobbyWaitMin: number;
  examRoomCollisionCount: number;
}

export interface TnaMetric {
  apptType: BookableApptType;
  label: string;
  tnaDays: number;
  targetDays: number;
  compliancePct: number;
  status: ComplianceStatus;
  openSlotsThisWeek: number;
}

export interface WeeklyTrendPoint {
  weekLabel: string;
  weekIndex: number;
  Acute: number;
  Routine: number;
  Wellness: number;
  Specialty: number;
}

export interface SupplyDemandRow {
  apptType: BookableApptType;
  shortLabel: string;
  supply: number;
  demand: number;
  delta: number;
  utilizationPct: number;
  mismatchFlag: 'DEFICIT' | 'SURPLUS' | 'BALANCED';
}

export interface ProviderDutyRow {
  providerId: string;
  name: string;
  role: string;
  branch: string;
  clinic: ClinicName;
  directCareHrs: number;
  adminHrs: number;
  readinessHrs: number;
  tdyLeaveHrs: number;
  frozenHrs: number;
  totalHrs: number;
  acuteRatioPct: number;
  frozenPct: number;
}

export interface ModalityStatRow {
  modality: VisitModality;
  shortLabel: string;
  slotCount: number;
  sharePct: number;
  avgDurationMin: number;
  clinicalHours: number;
  examRoomHoursSaved: number;
}

export interface ExamRoomCollision {
  id: string;
  clinic: ClinicName;
  day: DayOfWeek;
  timeBlock: string;
  inPersonCount: number;
  usableExamRooms: number;
  overflowCount: number;
  providerIds: string[];
  providerNames: string[];
  severity: 'BREACH' | 'WATCH';
}

export interface ClinicHeatmapRow {
  clinic: ClinicName;
  providerCount: number;
  usableExamRooms: number;
  acute24hPct: number;
  routine7dPct: number;
  wellnessSpec28dPct: number;
  utilizationPct: number;
  frozenPct: number;
  noShowPct: number;
  tnaDays: number;
  roomCollisions: number;
  avgLobbyWaitMin: number;
  overallStatus: ComplianceStatus;
}

export interface ClinicLeakageRow {
  clinic: ClinicName;
  weeklyPrimaryCareDeferred: number;
  weeklySpecialtyDeferred: number;
  monthlyDeferredTotal: number;
  monthlyLeakageCost: number;
  annualizedLeakageCost: number;
  slotsNeededPerWeekToRecapture: number;
  primaryDriver: string;
}

export interface TricareLeakageSummary {
  rows: ClinicLeakageRow[];
  totalMonthlyDeferred: number;
  totalMonthlyCost: number;
  totalAnnualizedCost: number;
  totalWeeklySlotsToRecapture: number;
}

export function getComplianceStatus(pct: number): ComplianceStatus {
  if (pct >= 90) return 'PASS';
  if (pct >= 75) return 'WATCH';
  return 'BREACH';
}

export function filterProvidersByScope(
  providers: Provider[],
  branch: BranchFilter,
  clinic: ClinicScope = 'Entire MTF / Wing'
): Provider[] {
  return providers.filter((p) => {
    if (!p.active) return false;
    if (branch !== 'Joint MTF' && p.service_branch !== branch) return false;
    if (clinic !== 'Entire MTF / Wing' && p.clinic !== clinic) return false;
    return true;
  });
}

// Keep backward-compatible helper alias
export function filterProvidersByBranch(
  providers: Provider[],
  branch: BranchFilter
): Provider[] {
  return filterProvidersByScope(providers, branch, 'Entire MTF / Wing');
}

export function filterSlotsByScope(
  slots: AnonymizedSlot[],
  providers: Provider[],
  branch: BranchFilter,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): AnonymizedSlot[] {
  const activeIds = new Set(filterProvidersByScope(providers, branch, clinic).map((p) => p.id));
  return slots.filter((s) => {
    if (!activeIds.has(s.provider_id)) return false;
    if (modality !== 'All Modalities' && isBookableSlotType(s.appt_type)) {
      if ((s.modality ?? 'In-Person') !== modality) return false;
    }
    return true;
  });
}

export function getScaledWeeklyDemand(
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing'
): Record<BookableApptType, number> {
  const totalActive = Math.max(1, allProviders.filter((p) => p.active).length);
  const filteredCount = filterProvidersByScope(allProviders, branch, clinic).length;
  const share = filteredCount / totalActive;

  const result = {} as Record<BookableApptType, number>;
  for (const t of BOOKABLE_TYPES) {
    result[t] = Math.max(1, Math.round(policy.weeklyDemandByType[t] * share));
  }
  return result;
}

function getLiveWaitMultiplier(supply: number, demand: number): number {
  if (supply <= 0) return 2.4;
  const ratio = demand / supply;
  if (ratio <= 0.85) return 0.65;
  if (ratio <= 1.0) return 0.85;
  if (ratio <= 1.15) return 1.05;
  return Math.min(2.2, 1.0 + (ratio - 1.0) * 1.45);
}

export function computeExamRoomCollisions(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing'
): ExamRoomCollision[] {
  const providerMap = new Map(allProviders.map((p) => [p.id, p]));
  const activeProviders = filterProvidersByScope(allProviders, branch, clinic);
  const activeIdSet = new Set(activeProviders.map((p) => p.id));

  // Group live week In-Person bookable slots by clinic + day + time_block
  // Independent providers (non-Med Tech) each require an exam room during In-Person slots
  const bucket = new Map<string, AnonymizedSlot[]>();

  for (const s of slots) {
    if (s.week_index !== 3) continue;
    if (!activeIdSet.has(s.provider_id)) continue;
    if (!isBookableSlotType(s.appt_type)) continue;
    if (s.provider_role === 'Med Tech') continue;
    if ((s.modality ?? 'In-Person') !== 'In-Person') continue;

    const key = `${s.clinic}|${s.day_of_week}|${s.time_block}`;
    const arr = bucket.get(key) ?? [];
    arr.push(s);
    bucket.set(key, arr);
  }

  const collisions: ExamRoomCollision[] = [];
  for (const [key, list] of bucket.entries()) {
    const [clinicName, day, timeBlock] = key.split('|') as [ClinicName, DayOfWeek, string];
    const rooms = policy.clinicConfigs[clinicName]?.usableExamRooms ?? 2;
    if (list.length > rooms) {
      const overflowCount = list.length - rooms;
      collisions.push({
        id: `col-${clinicName}-${day}-${timeBlock}`,
        clinic: clinicName,
        day,
        timeBlock,
        inPersonCount: list.length,
        usableExamRooms: rooms,
        overflowCount,
        providerIds: list.map((s) => s.provider_id),
        providerNames: list.map(
          (s) => providerMap.get(s.provider_id)?.display_name ?? s.provider_id
        ),
        severity: overflowCount >= 2 ? 'BREACH' : 'WATCH',
      });
    }
  }

  return collisions.sort((a, b) => b.overflowCount - a.overflowCount);
}

export function computeModalityStats(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  clinic: ClinicScope = 'Entire MTF / Wing'
): ModalityStatRow[] {
  const liveBookable = filterSlotsByScope(slots, allProviders, branch, clinic, 'All Modalities').filter(
    (s) => s.week_index === 3 && isBookableSlotType(s.appt_type)
  );
  const total = Math.max(1, liveBookable.length);

  const shortMap: Record<VisitModality, string> = {
    'In-Person': 'In-Person',
    'Video / DHA Connected Health': 'Video (DHA)',
    Telephone: 'Telephone',
  };

  return VISIT_MODALITIES.map((mod) => {
    const items = liveBookable.filter((s) => (s.modality ?? 'In-Person') === mod);
    const totalMin = items.reduce((a, s) => a + s.duration_min, 0);
    const clinicalHours = Number((totalMin / 60).toFixed(1));
    return {
      modality: mod,
      shortLabel: shortMap[mod],
      slotCount: items.length,
      sharePct: Number(((items.length / total) * 100).toFixed(1)),
      avgDurationMin: items.length > 0 ? Number((totalMin / items.length).toFixed(1)) : 0,
      clinicalHours,
      examRoomHoursSaved: mod === 'In-Person' ? 0 : clinicalHours,
    };
  });
}

export function computeSupplyDemand(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): SupplyDemandRow[] {
  const liveSlots = filterSlotsByScope(slots, allProviders, branch, clinic, modality).filter(
    (s) => s.week_index === 3
  );
  const demandMap = getScaledWeeklyDemand(allProviders, branch, policy, clinic);

  return BOOKABLE_TYPES.map((type) => {
    const supply = liveSlots.filter((s) => s.appt_type === type).length;
    const demand = demandMap[type];
    const delta = supply - demand;
    const util = supply > 0 ? Math.min(130, Math.round((demand / supply) * 100)) : 130;
    let mismatchFlag: 'DEFICIT' | 'SURPLUS' | 'BALANCED' = 'BALANCED';
    if (delta < -Math.max(2, Math.round(demand * 0.08))) mismatchFlag = 'DEFICIT';
    else if (delta > Math.max(4, Math.round(demand * 0.18))) mismatchFlag = 'SURPLUS';

    return {
      apptType: type,
      shortLabel: policy.slotConfigs[type].shortLabel,
      supply,
      demand,
      delta,
      utilizationPct: util,
      mismatchFlag,
    };
  });
}

export function computeKpis(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): KpiSummary {
  const filteredProviders = filterProvidersByScope(allProviders, branch, clinic);
  const liveSlots = filterSlotsByScope(slots, allProviders, branch, clinic, modality).filter(
    (s) => s.week_index === 3
  );
  const supplyDemand = computeSupplyDemand(slots, allProviders, branch, policy, clinic, modality);
  const sdMap = new Map(supplyDemand.map((r) => [r.apptType, r]));

  const bookableSlots = liveSlots.filter((s) => isBookableSlotType(s.appt_type));
  const totalBookableSlots = bookableSlots.length;
  const totalBookableMin = bookableSlots.reduce((acc, s) => acc + s.duration_min, 0);
  const netClinicalHoursPerWeek = Number((totalBookableMin / 60).toFixed(1));
  const weightedAvgTimePerPatient =
    totalBookableSlots > 0 ? Number((totalBookableMin / totalBookableSlots).toFixed(1)) : 0;

  const filledSlots = bookableSlots.filter(
    (s) => s.status === 'booked' || s.status === 'completed' || s.status === 'no_show'
  );
  const noShowSlots = bookableSlots.filter((s) => s.status === 'no_show');
  const templateUtilizationPct =
    totalBookableSlots > 0
      ? Number(((filledSlots.length / totalBookableSlots) * 100).toFixed(1))
      : 0;
  const noShowRatePct =
    filledSlots.length > 0
      ? Number(((noShowSlots.length / filledSlots.length) * 100).toFixed(1))
      : 0;

  const evaluated = bookableSlots.filter(
    (s) => s.status === 'booked' || s.status === 'completed'
  );
  let withinTarget = 0;
  for (const s of evaluated) {
    const target = getEffectiveAtcTarget(s.appt_type, policy);
    if (target === null) continue;
    const sd = sdMap.get(s.appt_type as BookableApptType);
    const mult = sd ? getLiveWaitMultiplier(sd.supply, sd.demand) : 1;
    if (s.days_waited * mult <= target) withinTarget++;
  }
  const overallAtcCompliancePct =
    evaluated.length > 0
      ? Number(((withinTarget / evaluated.length) * 100).toFixed(1))
      : 100;

  const totalFrozenSlots = liveSlots.filter((s) => s.appt_type === 'Frozen/Hold').length;
  const frozenRatioPct =
    liveSlots.length > 0
      ? Number(((totalFrozenSlots / liveSlots.length) * 100).toFixed(1))
      : 0;

  const virtualCount = bookableSlots.filter(
    (s) => s.modality && s.modality !== 'In-Person'
  ).length;
  const virtualSharePct =
    totalBookableSlots > 0
      ? Number(((virtualCount / totalBookableSlots) * 100).toFixed(1))
      : 0;

  const scopedClinics =
    clinic === 'Entire MTF / Wing'
      ? Array.from(new Set(filteredProviders.map((p) => p.clinic)))
      : [clinic];
  const avgLobbyWaitMin =
    scopedClinics.length > 0
      ? Number(
          (
            scopedClinics.reduce(
              (acc, c) => acc + (policy.clinicConfigs[c]?.avgLobbyWaitMin ?? 22),
              0
            ) / scopedClinics.length
          ).toFixed(1)
        )
      : 0;

  const collisions = computeExamRoomCollisions(slots, allProviders, branch, policy, clinic);
  const activeMedTechsCount = filteredProviders.filter((p) => p.role === 'Med Tech').length;
  const activeProvidersCount = filteredProviders.length - activeMedTechsCount;

  return {
    netClinicalHoursPerWeek,
    totalBookableSlots,
    weightedAvgTimePerPatient,
    templateUtilizationPct,
    noShowRatePct,
    overallAtcCompliancePct,
    complianceStatus: getComplianceStatus(overallAtcCompliancePct),
    totalFrozenSlots,
    frozenRatioPct,
    activeProvidersCount,
    activeMedTechsCount,
    virtualSharePct,
    avgLobbyWaitMin,
    examRoomCollisionCount: collisions.length,
  };
}

export function computeTnaMetrics(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): TnaMetric[] {
  const liveSlots = filterSlotsByScope(slots, allProviders, branch, clinic, modality).filter(
    (s) => s.week_index === 3
  );
  const supplyDemand = computeSupplyDemand(slots, allProviders, branch, policy, clinic, modality);
  const sdMap = new Map(supplyDemand.map((r) => [r.apptType, r]));

  const trackedTypes: BookableApptType[] = [
    'Acute',
    'Routine',
    'Wellness/PHA',
    'Specialty/Proc',
  ];

  return trackedTypes.map((type) => {
    const typeSlots = liveSlots.filter((s) => s.appt_type === type);
    const openSlots = typeSlots.filter((s) => s.status === 'open');
    const filled = typeSlots.filter(
      (s) => s.status === 'booked' || s.status === 'completed'
    );
    const targetDays = getEffectiveAtcTarget(type, policy) ?? 7;
    const sd = sdMap.get(type);
    const mult = sd ? getLiveWaitMultiplier(sd.supply, sd.demand) : 1;

    let within = 0;
    for (const s of filled) {
      if (s.days_waited * mult <= targetDays) within++;
    }
    const compliancePct =
      filled.length > 0 ? Number(((within / filled.length) * 100).toFixed(1)) : 100;

    const dayOrder: Record<string, number> = {
      Mon: 0.5,
      Tue: 1.5,
      Wed: 2.5,
      Thu: 3.5,
      Fri: 4.5,
      Sat: 5.5,
    };
    const sortedOpenDays = openSlots
      .map((s) => dayOrder[s.day_of_week] ?? 3)
      .sort((a, b) => a - b);

    let tnaDays: number;
    if (sortedOpenDays.length >= 3) {
      tnaDays = Number(Math.max(0.4, sortedOpenDays[2] * (mult * 0.65)).toFixed(1));
    } else if (sd && sd.supply > 0) {
      const backlogRatio = sd.demand / sd.supply;
      tnaDays = Number(
        Math.max(0.5, (targetDays * 0.65 + (3 - sortedOpenDays.length) * 1.4) * backlogRatio).toFixed(1)
      );
    } else {
      tnaDays = Number((targetDays * 1.6).toFixed(1));
    }

    let status = getComplianceStatus(compliancePct);
    if (tnaDays > targetDays * 1.25) status = 'BREACH';
    else if (tnaDays > targetDays && status === 'PASS') status = 'WATCH';

    return {
      apptType: type,
      label: policy.slotConfigs[type].label,
      tnaDays,
      targetDays,
      compliancePct,
      status,
      openSlotsThisWeek: openSlots.length,
    };
  });
}

export function computeWeeklyWaitTrend(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): WeeklyTrendPoint[] {
  const scopedSlots = filterSlotsByScope(slots, allProviders, branch, clinic, modality);
  const supplyDemand = computeSupplyDemand(slots, allProviders, branch, policy, clinic, modality);
  const sdMap = new Map(supplyDemand.map((r) => [r.apptType, r]));
  const labels = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4 (Live)'];

  return [0, 1, 2, 3].map((wk) => {
    const wkSlots = scopedSlots.filter(
      (s) =>
        s.week_index === wk &&
        (s.status === 'booked' || s.status === 'completed')
    );

    const avgFor = (type: BookableApptType): number => {
      const items = wkSlots.filter((s) => s.appt_type === type);
      if (items.length === 0) return 0;
      const mean = items.reduce((a, b) => a + b.days_waited, 0) / items.length;
      if (wk === 3) {
        const sd = sdMap.get(type);
        const mult = sd ? getLiveWaitMultiplier(sd.supply, sd.demand) : 1;
        return Number((mean * mult).toFixed(1));
      }
      return Number(mean.toFixed(1));
    };

    return {
      weekLabel: labels[wk],
      weekIndex: wk,
      Acute: avgFor('Acute'),
      Routine: avgFor('Routine'),
      Wellness: avgFor('Wellness/PHA'),
      Specialty: avgFor('Specialty/Proc'),
    };
  });
}

export function computeProviderDutyBreakdown(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing'
): ProviderDutyRow[] {
  const providers = filterProvidersByScope(allProviders, branch, clinic);
  const liveSlots = slots.filter((s) => s.week_index === 3);

  return providers.map((p) => {
    const pSlots = liveSlots.filter((s) => s.provider_id === p.id);
    let directCareMin = 0;
    let adminMin = 0;
    let readinessMin = 0;
    let tdyLeaveMin = 0;
    let frozenMin = 0;
    let bookableCount = 0;
    let acuteCount = 0;
    let frozenCount = 0;

    for (const s of pSlots) {
      const cfg = policy.slotConfigs[s.appt_type];
      if (!cfg) continue;
      if (cfg.isBookable) {
        directCareMin += s.duration_min;
        bookableCount++;
        if (s.appt_type === 'Acute') acuteCount++;
      } else if (cfg.category === 'Admin') {
        adminMin += s.duration_min;
      } else if (cfg.category === 'Readiness/Duty') {
        readinessMin += s.duration_min;
      } else if (cfg.category === 'TDY/Leave') {
        tdyLeaveMin += s.duration_min;
      } else if (cfg.category === 'Frozen') {
        frozenMin += s.duration_min;
        frozenCount++;
      }
    }

    const totalMin = directCareMin + adminMin + readinessMin + tdyLeaveMin + frozenMin;
    return {
      providerId: p.id,
      name: p.display_name,
      role: p.role,
      branch: p.service_branch,
      clinic: p.clinic,
      directCareHrs: Number((directCareMin / 60).toFixed(1)),
      adminHrs: Number((adminMin / 60).toFixed(1)),
      readinessHrs: Number((readinessMin / 60).toFixed(1)),
      tdyLeaveHrs: Number((tdyLeaveMin / 60).toFixed(1)),
      frozenHrs: Number((frozenMin / 60).toFixed(1)),
      totalHrs: Number((totalMin / 60).toFixed(1)),
      acuteRatioPct:
        bookableCount > 0 ? Number(((acuteCount / bookableCount) * 100).toFixed(1)) : 0,
      frozenPct:
        pSlots.length > 0 ? Number(((frozenCount / pSlots.length) * 100).toFixed(1)) : 0,
    };
  });
}

export function computeClinicHeatmap(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig
): ClinicHeatmapRow[] {
  return CLINIC_NAMES.map((clinicName) => {
    const providers = filterProvidersByScope(allProviders, branch, clinicName);
    const kpis = computeKpis(slots, allProviders, branch, policy, clinicName, 'All Modalities');
    const tna = computeTnaMetrics(slots, allProviders, branch, policy, clinicName, 'All Modalities');
    const acute = tna.find((t) => t.apptType === 'Acute');
    const routine = tna.find((t) => t.apptType === 'Routine');
    const wellness = tna.find((t) => t.apptType === 'Wellness/PHA');
    const specialty = tna.find((t) => t.apptType === 'Specialty/Proc');
    const wellnessSpecPct = Number(
      (((wellness?.compliancePct ?? 100) + (specialty?.compliancePct ?? 100)) / 2).toFixed(1)
    );
    const avgTna = Number(
      (((acute?.tnaDays ?? 0) + (routine?.tnaDays ?? 0)) / 2).toFixed(1)
    );

    return {
      clinic: clinicName,
      providerCount: providers.length,
      usableExamRooms: policy.clinicConfigs[clinicName]?.usableExamRooms ?? 2,
      acute24hPct: acute?.compliancePct ?? 100,
      routine7dPct: routine?.compliancePct ?? 100,
      wellnessSpec28dPct: wellnessSpecPct,
      utilizationPct: kpis.templateUtilizationPct,
      frozenPct: kpis.frozenRatioPct,
      noShowPct: kpis.noShowRatePct,
      tnaDays: avgTna,
      roomCollisions: kpis.examRoomCollisionCount,
      avgLobbyWaitMin: policy.clinicConfigs[clinicName]?.avgLobbyWaitMin ?? 22,
      overallStatus: kpis.complianceStatus,
    };
  });
}

export function computeTricareLeakage(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinicScope: ClinicScope = 'Entire MTF / Wing'
): TricareLeakageSummary {
  const clinics = clinicScope === 'Entire MTF / Wing' ? CLINIC_NAMES : [clinicScope];
  const { deferredPrimaryCareCost, deferredSpecialtyCost } = policy.leakageCosts;

  const rows: ClinicLeakageRow[] = clinics.map((c) => {
    const providers = filterProvidersByScope(allProviders, branch, c);
    if (providers.length === 0) {
      return {
        clinic: c,
        weeklyPrimaryCareDeferred: 0,
        weeklySpecialtyDeferred: 0,
        monthlyDeferredTotal: 0,
        monthlyLeakageCost: 0,
        annualizedLeakageCost: 0,
        slotsNeededPerWeekToRecapture: 0,
        primaryDriver: 'No active staff in branch filter',
      };
    }

    const tna = computeTnaMetrics(slots, allProviders, branch, policy, c, 'All Modalities');
    const sd = computeSupplyDemand(slots, allProviders, branch, policy, c, 'All Modalities');

    const acuteTna = tna.find((t) => t.apptType === 'Acute');
    const routineTna = tna.find((t) => t.apptType === 'Routine');
    const specTna = tna.find((t) => t.apptType === 'Specialty/Proc');
    const wellTna = tna.find((t) => t.apptType === 'Wellness/PHA');

    const acuteSd = sd.find((s) => s.apptType === 'Acute');
    const specSd = sd.find((s) => s.apptType === 'Specialty/Proc');

    // Estimate weekly deferred Primary Care visits when Acute breaches 24h or has deficit
    let weeklyPcDeferred = 0;
    if (acuteTna && (acuteTna.tnaDays > acuteTna.targetDays || acuteTna.compliancePct < 85)) {
      const breachGap = Math.max(0, 90 - acuteTna.compliancePct) / 100;
      const demandDeficit = Math.max(0, -(acuteSd?.delta ?? 0));
      weeklyPcDeferred = Math.round(
        Math.max(demandDeficit * 0.7, (acuteSd?.demand ?? 10) * breachGap * 0.55)
      );
    }
    if (routineTna && routineTna.compliancePct < 75) {
      weeklyPcDeferred += Math.round(((75 - routineTna.compliancePct) / 100) * 8);
    }

    // Estimate weekly deferred Specialty/Wellness visits when 28d target breaches
    let weeklySpecDeferred = 0;
    if (
      (specTna && (specTna.tnaDays > specTna.targetDays || specTna.compliancePct < 85)) ||
      (wellTna && wellTna.tnaDays > wellTna.targetDays)
    ) {
      const specGap = Math.max(0, 90 - (specTna?.compliancePct ?? 90)) / 100;
      const specDeficit = Math.max(0, -(specSd?.delta ?? 0));
      weeklySpecDeferred = Math.round(
        Math.max(specDeficit * 0.65, (specSd?.demand ?? 6) * specGap * 0.6)
      );
    }

    const monthlyPc = Math.round(weeklyPcDeferred * 4.33);
    const monthlySpec = Math.round(weeklySpecDeferred * 4.33);
    const monthlyDeferredTotal = monthlyPc + monthlySpec;
    const monthlyLeakageCost =
      monthlyPc * deferredPrimaryCareCost + monthlySpec * deferredSpecialtyCost;
    const annualizedLeakageCost = monthlyLeakageCost * 12;
    const slotsNeededPerWeekToRecapture = weeklyPcDeferred + weeklySpecDeferred;

    let primaryDriver = 'Within DHA ATC Standard';
    if (weeklyPcDeferred > 0 && weeklySpecDeferred > 0) {
      primaryDriver = '24h Acute + 28d Specialty Breach';
    } else if (weeklyPcDeferred > 0) {
      primaryDriver = '24h Acute / Urgent Care Leakage';
    } else if (weeklySpecDeferred > 0) {
      primaryDriver = '28d Specialty / Wellness Deferral';
    }

    return {
      clinic: c,
      weeklyPrimaryCareDeferred: weeklyPcDeferred,
      weeklySpecialtyDeferred: weeklySpecDeferred,
      monthlyDeferredTotal,
      monthlyLeakageCost,
      annualizedLeakageCost,
      slotsNeededPerWeekToRecapture,
      primaryDriver,
    };
  });

  return {
    rows,
    totalMonthlyDeferred: rows.reduce((a, r) => a + r.monthlyDeferredTotal, 0),
    totalMonthlyCost: rows.reduce((a, r) => a + r.monthlyLeakageCost, 0),
    totalAnnualizedCost: rows.reduce((a, r) => a + r.annualizedLeakageCost, 0),
    totalWeeklySlotsToRecapture: rows.reduce((a, r) => a + r.slotsNeededPerWeekToRecapture, 0),
  };
}

export interface ProviderCognitiveLoadRow {
  providerId: string;
  name: string;
  role: string;
  clinic: ClinicName;
  avgDailyCognitiveLoad: number;
  maxHighIntensityStreak: number;
  adminBufferRatioPct: number;
  status: CognitiveLoadStatus;
  overloadReason?: string;
  suggestedBufferDay?: DayOfWeek;
  suggestedBufferTimeBlock?: string;
}

export function computeProviderCognitiveLoad(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing'
): ProviderCognitiveLoadRow[] {
  const providers = filterProvidersByScope(allProviders, branch, clinic);
  const liveSlots = slots.filter((s) => s.week_index === 3);
  const weights = policy.cognitiveWeights;
  const maxStreakLimit = policy.validation.maxConsecutiveHighIntensity;
  const minBufferPct = policy.validation.minAdminBufferRatioPct;

  return providers.map((p) => {
    const pSlots = liveSlots.filter((s) => s.provider_id === p.id);
    let totalCognitive = 0;
    let adminMin = 0;
    let totalDutyMin = 0;
    let activeDays = 0;

    let maxStreak = 0;
    let bestDay: DayOfWeek | undefined;
    let bestTimeBlock: string | undefined;

    for (const day of STANDARD_DAYS) {
      const daySlots = pSlots
        .filter((s) => s.day_of_week === day)
        .sort((a, b) => a.time_block.localeCompare(b.time_block));
      if (daySlots.length === 0) continue;
      activeDays++;

      let currentStreak = 0;
      for (const s of daySlots) {
        const w = weights[s.appt_type] ?? 0;
        totalCognitive += w;
        totalDutyMin += s.duration_min;
        if (s.appt_type === 'Admin/Charting') {
          adminMin += s.duration_min;
        }

        // High-intensity or uninterrupted direct care streak check
        const isBuffer = !isBookableSlotType(s.appt_type);
        const isHighIntensity =
          w >= 1.5 ||
          s.appt_type === 'Acute' ||
          s.appt_type === 'Specialty/Proc' ||
          (p.role !== 'Med Tech' && isBookableSlotType(s.appt_type) && currentStreak > 0 && w >= 1.0);

        if (isBuffer) {
          currentStreak = 0;
        } else if (isHighIntensity) {
          currentStreak++;
          if (currentStreak > maxStreak) {
            maxStreak = currentStreak;
            bestDay = day;
            bestTimeBlock = s.time_block;
          }
        } else {
          currentStreak = 0;
        }
      }
    }

    const avgDailyCognitiveLoad =
      activeDays > 0 ? Number((totalCognitive / activeDays).toFixed(1)) : 0;
    const adminBufferRatioPct =
      totalDutyMin > 0 ? Number(((adminMin / totalDutyMin) * 100).toFixed(1)) : 0;

    let status: CognitiveLoadStatus = 'Sustainable';
    let overloadReason: string | undefined;

    if (p.role !== 'Med Tech') {
      if (maxStreak >= maxStreakLimit) {
        status = 'Overload Risk';
        overloadReason = `${maxStreak} consecutive high-intensity visits without an Admin/Charting break`;
      } else if (adminBufferRatioPct < minBufferPct) {
        status = 'Overload Risk';
        overloadReason = `Admin buffer ratio is ${adminBufferRatioPct}% (below ${minBufferPct}% floor)`;
      } else if (avgDailyCognitiveLoad >= 15.5) {
        status = 'Overload Risk';
        overloadReason = `Daily cognitive load index (${avgDailyCognitiveLoad}) exceeds sustainability cap`;
      } else if (
        maxStreak >= maxStreakLimit - 1 ||
        adminBufferRatioPct < minBufferPct + 3 ||
        avgDailyCognitiveLoad >= 13.0
      ) {
        status = 'Elevated';
        overloadReason = `Approaching cognitive ceiling (streak ${maxStreak}, buffer ${adminBufferRatioPct}%)`;
      }
    } else if (adminBufferRatioPct < 6) {
      status = 'Elevated';
      overloadReason = 'Low tech charting/prep buffer';
    }

    // Fallback suggested slot if buffer ratio is low even without a long streak
    if (status === 'Overload Risk' && !bestTimeBlock) {
      const candidate = pSlots.find(
        (s) =>
          isBookableSlotType(s.appt_type) &&
          (s.time_block === '10:30' || s.time_block === '14:30')
      );
      if (candidate) {
        bestDay = candidate.day_of_week;
        bestTimeBlock = candidate.time_block;
      }
    }

    return {
      providerId: p.id,
      name: p.display_name,
      role: p.role,
      clinic: p.clinic,
      avgDailyCognitiveLoad,
      maxHighIntensityStreak: maxStreak,
      adminBufferRatioPct,
      status,
      overloadReason,
      suggestedBufferDay: bestDay,
      suggestedBufferTimeBlock: bestTimeBlock,
    };
  });
}

export interface IntradayLobbyPoint {
  timeBlock: string;
  avgWaitMin: number;
  p90WaitMin: number;
  targetMin: number;
  inPersonCount: number;
}

export interface LobbyWaitCascadeResult {
  curve: IntradayLobbyPoint[];
  avgLobbyWaitMin: number;
  p90LobbyWaitMin: number;
  peakWaitMin: number;
  peakTimeBlock: string;
  exceeds30MinBlocks: number;
  status: ComplianceStatus;
  suggestedCatchUpBlock: string;
}

export function computeLobbyWaitCascade(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  overrunVarianceMin: number = 4
): LobbyWaitCascadeResult {
  const scopedProviders = filterProvidersByScope(allProviders, branch, clinic);
  const activeIds = new Set(scopedProviders.map((p) => p.id));
  const liveSlots = slots.filter(
    (s) => s.week_index === 3 && activeIds.has(s.provider_id)
  );

  // Baseline clinic check-in / vitals wait (minutes)
  const scopedClinics =
    clinic === 'Entire MTF / Wing'
      ? Array.from(new Set(scopedProviders.map((p) => p.clinic)))
      : [clinic];
  const baseClinicWait =
    scopedClinics.length > 0
      ? scopedClinics.reduce(
          (a, c) => a + (policy.clinicConfigs[c]?.avgLobbyWaitMin ?? 20),
          0
        ) / scopedClinics.length
      : 18;
  const startingBaseline = Math.max(6, Math.round(baseClinicWait * 0.42));

  let cumulativeDelay = startingBaseline;
  const curve: IntradayLobbyPoint[] = [];

  for (const tb of STANDARD_TIME_BLOCKS) {
    // Lunch reset at 13:00 absorbs ~55% of morning cascade delay
    if (tb === '13:00') {
      cumulativeDelay = Math.max(startingBaseline + 2, cumulativeDelay * 0.45);
    }

    const blockSlots = liveSlots.filter((s) => s.time_block === tb);
    const inPersonBookable = blockSlots.filter(
      (s) =>
        isBookableSlotType(s.appt_type) &&
        s.provider_role !== 'Med Tech' &&
        (s.modality ?? 'In-Person') === 'In-Person'
    );
    const adminBuffers = blockSlots.filter(
      (s) => s.appt_type === 'Admin/Charting' && s.provider_role !== 'Med Tech'
    );

    const highIntensityInPerson = inPersonBookable.filter(
      (s) => s.appt_type === 'Acute' || s.appt_type === 'Specialty/Proc'
    ).length;
    const routineInPerson = inPersonBookable.length - highIntensityInPerson;

    const providerDivisor = Math.max(
      1,
      scopedProviders.filter((p) => p.role !== 'Med Tech').length * 5
    );

    // Average per-provider overrun added in this 30-min block
    const addedOverrun =
      ((highIntensityInPerson * overrunVarianceMin * 1.15 +
        routineInPerson * overrunVarianceMin * 0.42) /
        providerDivisor) *
      1.6;

    // Admin/Charting buffers absorb accumulated cascade delay
    const bufferRelief = (adminBuffers.length / providerDivisor) * 14;

    cumulativeDelay = Math.max(
      startingBaseline,
      Math.min(58, cumulativeDelay + addedOverrun - bufferRelief)
    );

    const avgWaitMin = Number(cumulativeDelay.toFixed(1));
    const p90WaitMin = Number(
      Math.min(68, avgWaitMin * 1.28 + overrunVarianceMin * 0.85).toFixed(1)
    );

    curve.push({
      timeBlock: tb,
      avgWaitMin,
      p90WaitMin,
      targetMin: policy.validation.maxLobbyWaitMin,
      inPersonCount: Math.round(inPersonBookable.length / 5),
    });
  }

  const avgLobbyWaitMin = Number(
    (curve.reduce((a, p) => a + p.avgWaitMin, 0) / Math.max(1, curve.length)).toFixed(1)
  );
  const p90LobbyWaitMin = Number(
    (curve.reduce((a, p) => a + p.p90WaitMin, 0) / Math.max(1, curve.length)).toFixed(1)
  );

  let peakPoint = curve[0] ?? { timeBlock: '11:00', avgWaitMin: 0, p90WaitMin: 0 };
  for (const pt of curve) {
    if (pt.avgWaitMin > peakPoint.avgWaitMin) peakPoint = pt;
  }

  const exceeds30MinBlocks = curve.filter(
    (p) => p.avgWaitMin > policy.validation.maxLobbyWaitMin
  ).length;

  let status: ComplianceStatus = 'PASS';
  if (
    avgLobbyWaitMin > policy.validation.maxLobbyWaitMin ||
    peakPoint.avgWaitMin > policy.validation.maxLobbyWaitMin + 6
  ) {
    status = 'BREACH';
  } else if (
    p90LobbyWaitMin > policy.validation.maxLobbyWaitMin ||
    exceeds30MinBlocks > 0
  ) {
    status = 'WATCH';
  }

  const suggestedCatchUpBlock =
    peakPoint.timeBlock >= '13:00' ? '14:30' : '10:00';

  return {
    curve,
    avgLobbyWaitMin,
    p90LobbyWaitMin,
    peakWaitMin: peakPoint.avgWaitMin,
    peakTimeBlock: peakPoint.timeBlock,
    exceeds30MinBlocks,
    status,
    suggestedCatchUpBlock,
  };
}

