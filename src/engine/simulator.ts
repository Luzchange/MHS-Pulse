import {
  AnonymizedSlot,
  BranchFilter,
  ClinicScope,
  ComplianceStatus,
  ModalityFilter,
  PolicyConfig,
  Provider,
  SimulatorParams,
} from '../types/mhs';
import {
  computeKpis,
  computeSupplyDemand,
  filterProvidersByScope,
  getComplianceStatus,
} from './analytics';

export interface SimulationSnapshot {
  weeklyCapacitySlots: number;
  effectiveClinicalHours: number;
  projectedAtcCompliancePct: number;
  complianceStatus: ComplianceStatus;
  weeklyDemandSlots: number;
  backlogRemaining: number;
  utilizationPct: number;
  avgTimePerPatientMin: number;
}

export interface SimulationResult {
  before: SimulationSnapshot;
  after: SimulationSnapshot;
  deltas: {
    capacitySlots: number;
    atcCompliancePct: number;
    backlogRemaining: number;
    clinicalHours: number;
  };
}

export function getDefaultSimulatorParams(
  slots: AnonymizedSlot[],
  providers: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): SimulatorParams {
  const kpis = computeKpis(slots, providers, branch, policy, clinic, modality);
  return {
    providerDelta: 0,
    medTechDelta: 0,
    routineDurationMin: policy.slotConfigs.Routine.defaultDurationMin,
    acuteDurationMin: policy.slotConfigs.Acute.defaultDurationMin,
    tdyLeavePct: 5,
    noShowRatePct: Math.round(kpis.noShowRatePct),
    demandSurgePct: 0,
  };
}

export function runWhatIfSimulation(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  params: SimulatorParams,
  clinic: ClinicScope = 'Entire MTF / Wing',
  modality: ModalityFilter = 'All Modalities'
): SimulationResult {
  const kpis = computeKpis(slots, allProviders, branch, policy, clinic, modality);
  const supplyDemand = computeSupplyDemand(slots, allProviders, branch, policy, clinic, modality);
  const activeProviders = filterProvidersByScope(allProviders, branch, clinic);

  const baseIndependent = Math.max(
    1,
    activeProviders.filter((p) => p.role !== 'Med Tech').length
  );
  const baseMedTechs = activeProviders.filter((p) => p.role === 'Med Tech').length;
  const baseTotalDemand = supplyDemand.reduce((a, r) => a + r.demand, 0);
  const baseCapacity = kpis.totalBookableSlots;
  const baseBacklog = Math.max(
    0,
    Math.round(baseTotalDemand - baseCapacity * (1 - kpis.noShowRatePct / 100))
  );

  const before: SimulationSnapshot = {
    weeklyCapacitySlots: baseCapacity,
    effectiveClinicalHours: kpis.netClinicalHoursPerWeek,
    projectedAtcCompliancePct: kpis.overallAtcCompliancePct,
    complianceStatus: kpis.complianceStatus,
    weeklyDemandSlots: baseTotalDemand,
    backlogRemaining: baseBacklog,
    utilizationPct: kpis.templateUtilizationPct,
    avgTimePerPatientMin: kpis.weightedAvgTimePerPatient,
  };

  const newIndependent = Math.max(1, baseIndependent + params.providerDelta);
  const newMedTechs = Math.max(0, baseMedTechs + params.medTechDelta);

  const providerFactor = newIndependent / baseIndependent;
  const techRatioDelta =
    newMedTechs / Math.max(1, newIndependent) -
    baseMedTechs / Math.max(1, baseIndependent);
  const techThroughputFactor = Math.max(0.82, Math.min(1.22, 1 + techRatioDelta * 0.14));

  const baseRoutine = policy.slotConfigs.Routine.defaultDurationMin;
  const baseAcute = policy.slotConfigs.Acute.defaultDurationMin;
  const routineTimeFactor = baseRoutine / Math.max(10, params.routineDurationMin);
  const acuteTimeFactor = baseAcute / Math.max(10, params.acuteDurationMin);
  const blendedDurationFactor =
    0.38 * routineTimeFactor + 0.25 * acuteTimeFactor + 0.37 * 1.0;

  const tdyFactor = Math.max(0.5, (100 - params.tdyLeavePct) / 95);

  const afterClinicalHours = Number(
    (kpis.netClinicalHoursPerWeek * providerFactor * tdyFactor).toFixed(1)
  );
  const afterCapacity = Math.max(
    1,
    Math.round(
      baseCapacity * providerFactor * techThroughputFactor * blendedDurationFactor * tdyFactor
    )
  );

  const afterDemand = Math.max(
    1,
    Math.round(baseTotalDemand * (1 + params.demandSurgePct / 100))
  );

  const effectiveSupply = afterCapacity * (1 - params.noShowRatePct / 100);
  const afterBacklog = Math.max(0, Math.round(afterDemand - effectiveSupply));

  const baseRatio = baseCapacity / Math.max(1, baseTotalDemand);
  const afterRatio = effectiveSupply / Math.max(1, afterDemand);
  const ratioDelta = afterRatio - baseRatio;

  const projectedAtcCompliancePct = Number(
    Math.max(28, Math.min(99.5, kpis.overallAtcCompliancePct + ratioDelta * 48)).toFixed(1)
  );

  const afterUtilization = Number(
    Math.min(100, Math.max(35, (afterDemand / Math.max(1, afterCapacity)) * 100)).toFixed(1)
  );
  const afterAvgTime = Number(
    ((afterClinicalHours * 60) / Math.max(1, afterCapacity)).toFixed(1)
  );

  const after: SimulationSnapshot = {
    weeklyCapacitySlots: afterCapacity,
    effectiveClinicalHours: afterClinicalHours,
    projectedAtcCompliancePct,
    complianceStatus: getComplianceStatus(projectedAtcCompliancePct),
    weeklyDemandSlots: afterDemand,
    backlogRemaining: afterBacklog,
    utilizationPct: afterUtilization,
    avgTimePerPatientMin: afterAvgTime,
  };

  return {
    before,
    after,
    deltas: {
      capacitySlots: after.weeklyCapacitySlots - before.weeklyCapacitySlots,
      atcCompliancePct: Number(
        (after.projectedAtcCompliancePct - before.projectedAtcCompliancePct).toFixed(1)
      ),
      backlogRemaining: after.backlogRemaining - before.backlogRemaining,
      clinicalHours: Number(
        (after.effectiveClinicalHours - before.effectiveClinicalHours).toFixed(1)
      ),
    },
  };
}
