import {
  AnonymizedSlot,
  BranchFilter,
  ClinicScope,
  PolicyConfig,
  Provider,
  ReadinessSurgeConfig,
  SurgePresetId,
} from '../types/mhs';
import { computeKpis, computeTnaMetrics } from './analytics';

export interface SurgePresetMeta {
  id: Exclude<SurgePresetId, 'none'>;
  label: string;
  shortDesc: string;
  durationDays: number;
  providersPulledPct: number;
  medTechsPulledPct: number;
  clinicalImpactNote: string;
}

export const SURGE_PRESETS: SurgePresetMeta[] = [
  {
    id: 'flu_drive',
    label: 'Flu Shot / Immunization Drive',
    shortDesc: 'Pulls Med Techs (4N0/68W/HM) + 1 supervising provider for 2 days',
    durationDays: 2,
    providersPulledPct: 15,
    medTechsPulledPct: 75,
    clinicalImpactNote: 'Reduced tech intake support slows provider turnover and displaces immunization/routine capacity.',
  },
  {
    id: 'pha_blitz',
    label: 'PHA / Periodic Health Assessment Blitz',
    shortDesc: 'Redirects 50% of Wellness/Routine blocks to PHA reviews for 1 week',
    durationDays: 5,
    providersPulledPct: 45,
    medTechsPulledPct: 30,
    clinicalImpactNote: 'Accelerates unit IMR green-up while temporarily squeezing Routine & Acute bookable slots.',
  },
  {
    id: 'pre_deployment',
    label: 'Pre-Deployment Screening Wave',
    shortDesc: 'High-volume readiness slots across MD/PA/NP & Flight Surgeons (4 days)',
    durationDays: 4,
    providersPulledPct: 35,
    medTechsPulledPct: 40,
    clinicalImpactNote: 'Redirects Flight Medicine & PCMH capacity to deployment clearance physicals and waivers.',
  },
  {
    id: 'unit_down_day',
    label: 'Squadron / Unit Down Day',
    shortDesc: 'Reduces clinic bookable supply by 100% for 1 day (urgent/on-call only)',
    durationDays: 1,
    providersPulledPct: 92,
    medTechsPulledPct: 90,
    clinicalImpactNote: 'Retains skeleton urgent/sick-call coverage only; displaces full day of scheduled primary care.',
  },
  {
    id: 'custom',
    label: 'Custom Event',
    shortDesc: 'Configure duration (days), % providers pulled, and % Med Techs pulled',
    durationDays: 3,
    providersPulledPct: 30,
    medTechsPulledPct: 50,
    clinicalImpactNote: 'Custom operational disruption modeling without altering your baseline live template.',
  },
];

export interface SurgeImpactResult {
  active: boolean;
  presetLabel: string;
  slotsDisplaced: number;
  projectedPeakAcuteWaitDays: number;
  projectedPeakRoutineWaitDays: number;
  projectedPeakWellnessWaitDays: number;
  estimatedRecoveryDays: number;
  dailyRecaptureRateSlots: number;
  displacedSharePct: number;
}

export function computeReadinessSurgeImpact(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  clinic: ClinicScope,
  policy: PolicyConfig,
  surge: ReadinessSurgeConfig
): SurgeImpactResult {
  const kpis = computeKpis(slots, allProviders, branch, policy, clinic, 'All Modalities');
  const tna = computeTnaMetrics(slots, allProviders, branch, policy, clinic, 'All Modalities');

  const baseAcute = tna.find((t) => t.apptType === 'Acute')?.tnaDays ?? 1.0;
  const baseRoutine = tna.find((t) => t.apptType === 'Routine')?.tnaDays ?? 5.0;
  const baseWellness = tna.find((t) => t.apptType === 'Wellness/PHA')?.tnaDays ?? 14.0;

  if (!surge.active || surge.preset === 'none') {
    return {
      active: false,
      presetLabel: 'Normal Operations',
      slotsDisplaced: 0,
      projectedPeakAcuteWaitDays: baseAcute,
      projectedPeakRoutineWaitDays: baseRoutine,
      projectedPeakWellnessWaitDays: baseWellness,
      estimatedRecoveryDays: 0,
      dailyRecaptureRateSlots: 0,
      displacedSharePct: 0,
    };
  }

  const presetMeta = SURGE_PRESETS.find((p) => p.id === surge.preset);
  const dailyBookableSlots = Math.max(1, kpis.totalBookableSlots / 5);

  // Provider pull directly displaces direct care slots; Med Tech pull adds intake drag (~22% weight)
  const effectivePullFraction = Math.min(
    1.0,
    (surge.providersPulledPct / 100) * 0.82 + (surge.medTechsPulledPct / 100) * 0.22
  );
  const slotsDisplaced = Math.max(
    1,
    Math.round(dailyBookableSlots * surge.durationDays * effectivePullFraction)
  );
  const displacedSharePct = Number(
    Math.min(100, (slotsDisplaced / Math.max(1, kpis.totalBookableSlots)) * 100).toFixed(1)
  );

  // Projected Peak ATC wait times scale with duration and effective pull
  const surgeIntensity = effectivePullFraction * (surge.durationDays / 2.5);
  const projectedPeakAcuteWaitDays = Number(
    Math.min(7.5, baseAcute + surgeIntensity * 1.45).toFixed(1)
  );
  const projectedPeakRoutineWaitDays = Number(
    Math.min(28, baseRoutine + surgeIntensity * 3.8).toFixed(1)
  );
  const projectedPeakWellnessWaitDays = Number(
    Math.min(45, baseWellness + surgeIntensity * 5.2).toFixed(1)
  );

  // Recovery Window: how many business days to absorb displaced backlog using spare open capacity + 12% surge flex
  const spareOpenFraction = Math.max(0.14, (100 - kpis.templateUtilizationPct) / 100 + 0.12);
  const dailyRecaptureRateSlots = Math.max(
    2,
    Number((dailyBookableSlots * spareOpenFraction).toFixed(1))
  );
  const estimatedRecoveryDays = Math.max(
    1,
    Math.ceil(slotsDisplaced / dailyRecaptureRateSlots)
  );

  return {
    active: true,
    presetLabel: presetMeta?.label ?? 'Custom Readiness Event',
    slotsDisplaced,
    projectedPeakAcuteWaitDays,
    projectedPeakRoutineWaitDays,
    projectedPeakWellnessWaitDays,
    estimatedRecoveryDays,
    dailyRecaptureRateSlots,
    displacedSharePct,
  };
}
