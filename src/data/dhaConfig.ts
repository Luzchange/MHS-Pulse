import {
  BookableApptType,
  BranchConfig,
  ClinicConfig,
  ClinicName,
  DayOfWeek,
  NonBookableSlotType,
  PolicyConfig,
  ProviderRole,
  ServiceBranch,
  SlotType,
  SlotTypeConfig,
  VisitModality,
} from '../types/mhs';

export const SERVICE_BRANCHES: ServiceBranch[] = [
  'Air Force',
  'Army',
  'Navy/USMC',
  'Space Force',
];

export const CLINIC_NAMES: ClinicName[] = [
  'Family Health',
  'Flight Medicine',
  'Pediatrics',
  'Physical Therapy',
  'Dental/Optometry',
];

export const VISIT_MODALITIES: VisitModality[] = [
  'In-Person',
  'Video / DHA Connected Health',
  'Telephone',
];

export const PROVIDER_ROLES: ProviderRole[] = [
  'MD/DO',
  'Flight Surgeon',
  'PA/NP',
  'IDC/Medic',
  'Med Tech',
];

export const BOOKABLE_TYPES: BookableApptType[] = [
  'Acute',
  'Routine',
  'Wellness/PHA',
  'Specialty/Proc',
  'Established/F/U',
  'Med Tech Task',
];

export const NON_BOOKABLE_TYPES: NonBookableSlotType[] = [
  'Admin/Charting',
  'Military Duty/PT',
  'TDY/Leave',
  'Frozen/Hold',
];

export const ALL_SLOT_TYPES: SlotType[] = [...BOOKABLE_TYPES, ...NON_BOOKABLE_TYPES];

export const STANDARD_DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const EXTENDED_DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const STANDARD_TIME_BLOCKS: string[] = [
  '07:30',
  '08:00',
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

export const EXTENDED_TIME_BLOCKS: string[] = [
  '07:00',
  ...STANDARD_TIME_BLOCKS,
  '16:30',
  '17:00',
];

export const DEFAULT_CLINIC_CONFIGS: Record<ClinicName, ClinicConfig> = {
  'Family Health': {
    clinic: 'Family Health',
    usableExamRooms: 2, // Intentionally tight vs 3 providers to surface real-time collision alerts
    avgLobbyWaitMin: 27,
    description: 'Joint Primary Care Medical Home (PCMH / SCMH / MHP)',
  },
  'Flight Medicine': {
    clinic: 'Flight Medicine',
    usableExamRooms: 2,
    avgLobbyWaitMin: 19,
    description: 'Flight & Operational Medicine (FOMC / Aerospace Readiness)',
  },
  Pediatrics: {
    clinic: 'Pediatrics',
    usableExamRooms: 2,
    avgLobbyWaitMin: 32, // Slightly above 30-min lobby wait standard
    description: 'Dependent & Well-Child Pediatric Clinic',
  },
  'Physical Therapy': {
    clinic: 'Physical Therapy',
    usableExamRooms: 2,
    avgLobbyWaitMin: 16,
    description: 'Musculoskeletal & Human Performance Rehab',
  },
  'Dental/Optometry': {
    clinic: 'Dental/Optometry',
    usableExamRooms: 2,
    avgLobbyWaitMin: 22,
    description: 'Annual Readiness Dental & Optometry Exams',
  },
};

export const DEFAULT_SLOT_CONFIGS: Record<SlotType, SlotTypeConfig> = {
  Acute: {
    type: 'Acute',
    label: 'Acute / Urgent (24h)',
    shortLabel: 'Acute',
    isBookable: true,
    defaultDurationMin: 20,
    atcTargetDays: 1,
    enhancedTargetDays: 1,
    category: 'Direct Care',
    colorHex: '#ef4444',
  },
  Routine: {
    type: 'Routine',
    label: 'Routine Primary Care',
    shortLabel: 'Routine',
    isBookable: true,
    defaultDurationMin: 25,
    atcTargetDays: 7,
    enhancedTargetDays: 3,
    category: 'Direct Care',
    colorHex: '#0ea5e9',
  },
  'Wellness/PHA': {
    type: 'Wellness/PHA',
    label: 'Wellness / Preventive / PHA',
    shortLabel: 'Wellness/PHA',
    isBookable: true,
    defaultDurationMin: 40,
    atcTargetDays: 28,
    enhancedTargetDays: 7,
    category: 'Direct Care',
    colorHex: '#10b981',
  },
  'Specialty/Proc': {
    type: 'Specialty/Proc',
    label: 'Specialty / Procedure / Flight Phys',
    shortLabel: 'Spec/Proc',
    isBookable: true,
    defaultDurationMin: 40,
    atcTargetDays: 28,
    enhancedTargetDays: 28,
    category: 'Direct Care',
    colorHex: '#8b5cf6',
  },
  'Established/F/U': {
    type: 'Established/F/U',
    label: 'Established / Follow-Up',
    shortLabel: 'Follow-Up',
    isBookable: true,
    defaultDurationMin: 20,
    atcTargetDays: 14,
    enhancedTargetDays: 14,
    category: 'Direct Care',
    colorHex: '#06b6d4',
  },
  'Med Tech Task': {
    type: 'Med Tech Task',
    label: 'Med Tech / Vitals / Imm / Triage',
    shortLabel: 'Tech Task',
    isBookable: true,
    defaultDurationMin: 15,
    atcTargetDays: 3,
    enhancedTargetDays: 1,
    category: 'Direct Care',
    colorHex: '#14b8a6',
  },
  'Admin/Charting': {
    type: 'Admin/Charting',
    label: 'Admin / Charting / Profile / AF469',
    shortLabel: 'Admin/Chart',
    isBookable: false,
    defaultDurationMin: 30,
    atcTargetDays: null,
    category: 'Admin',
    colorHex: '#64748b',
  },
  'Military Duty/PT': {
    type: 'Military Duty/PT',
    label: 'Military Duty / PT / Cmdr Call / Readiness',
    shortLabel: 'Mil Duty/PT',
    isBookable: false,
    defaultDurationMin: 30,
    atcTargetDays: null,
    category: 'Readiness/Duty',
    colorHex: '#6366f1',
  },
  'TDY/Leave': {
    type: 'TDY/Leave',
    label: 'TDY / Leave / Deployment',
    shortLabel: 'TDY/Leave',
    isBookable: false,
    defaultDurationMin: 30,
    atcTargetDays: null,
    category: 'TDY/Leave',
    colorHex: '#f59e0b',
  },
  'Frozen/Hold': {
    type: 'Frozen/Hold',
    label: 'Frozen / Unapproved Hold',
    shortLabel: 'Frozen/Hold',
    isBookable: false,
    defaultDurationMin: 30,
    atcTargetDays: null,
    category: 'Frozen',
    colorHex: '#f43f5e',
  },
};

export const DEFAULT_BRANCH_CONFIGS: Record<ServiceBranch, BranchConfig> = {
  'Air Force': {
    branch: 'Air Force',
    shortCode: 'USAF',
    clinicCategories: ['Family Health', 'Flight Medicine', 'Pediatrics', 'Physical Therapy', 'Dental/Optometry'],
    roleLabels: {
      'MD/DO': 'Family Physician (44F3)',
      'Flight Surgeon': 'Flight Surgeon (48R3)',
      'PA/NP': 'Physician Assistant / NP (42G3 / 46Y3)',
      'IDC/Medic': 'IDMT (4N0X1C)',
      'Med Tech': 'Aerospace Med Tech (4N0X1 / 4A0X1)',
    },
  },
  Army: {
    branch: 'Army',
    shortCode: 'USA',
    clinicCategories: ['Family Health', 'Flight Medicine', 'Pediatrics', 'Physical Therapy', 'Dental/Optometry'],
    roleLabels: {
      'MD/DO': 'Army PCM Physician (61H)',
      'Flight Surgeon': 'Army Flight Surgeon (61N)',
      'PA/NP': 'Army PA / FNP (65D / 66P)',
      'IDC/Medic': 'Senior Combat Medic (68W)',
      'Med Tech': 'Combat Medic Specialist (68W)',
    },
  },
  'Navy/USMC': {
    branch: 'Navy/USMC',
    shortCode: 'USN/USMC',
    clinicCategories: ['Family Health', 'Flight Medicine', 'Pediatrics', 'Physical Therapy', 'Dental/Optometry'],
    roleLabels: {
      'MD/DO': 'Naval Medical Officer (MC)',
      'Flight Surgeon': 'Naval Flight Surgeon (FS)',
      'PA/NP': 'MSC PA / NC NP',
      'IDC/Medic': 'Independent Duty Corpsman (HM/IDC)',
      'Med Tech': 'Hospital Corpsman (HM)',
    },
  },
  'Space Force': {
    branch: 'Space Force',
    shortCode: 'USSF',
    clinicCategories: ['Family Health', 'Flight Medicine', 'Pediatrics', 'Physical Therapy', 'Dental/Optometry'],
    roleLabels: {
      'MD/DO': 'Guardian PCM Physician (44F3)',
      'Flight Surgeon': 'Aerospace / Space Surgeon (48A3)',
      'PA/NP': 'Operational PA / NP (42G3)',
      'IDC/Medic': 'Operational Med Support (4N0X1C)',
      'Med Tech': 'Guardian Med Tech (4N0X1)',
    },
  },
};

export const DEFAULT_COGNITIVE_WEIGHTS: Record<SlotType, number> = {
  Acute: 1.5,
  'Specialty/Proc': 1.8,
  Routine: 1.0,
  'Wellness/PHA': 1.0,
  'Established/F/U': 0.9,
  'Med Tech Task': 0.5,
  'Admin/Charting': 0.0,
  'Military Duty/PT': 0.0,
  'TDY/Leave': 0.0,
  'Frozen/Hold': 0.0,
};

export const DEFAULT_POLICY: PolicyConfig = {
  enhancedRoutineGoal: false,
  enhancedWellnessGoal: false,
  slotConfigs: DEFAULT_SLOT_CONFIGS,
  branchConfigs: DEFAULT_BRANCH_CONFIGS,
  clinicConfigs: DEFAULT_CLINIC_CONFIGS,
  validation: {
    minAcuteRatioPct: 22,
    minAdminHoursPerWeek: 4.0,
    maxFrozenPct: 10,
    maxLobbyWaitMin: 30,
    maxConsecutiveHighIntensity: 6,
    minAdminBufferRatioPct: 10,
  },
  cognitiveWeights: DEFAULT_COGNITIVE_WEIGHTS,
  leakageCosts: {
    deferredPrimaryCareCost: 285,
    deferredSpecialtyCost: 640,
  },
  weeklyDemandByType: {
    Acute: 165,
    Routine: 185,
    'Wellness/PHA': 82,
    'Specialty/Proc': 62,
    'Established/F/U': 90,
    'Med Tech Task': 135,
  },
};

export function getEffectiveAtcTarget(
  type: SlotType,
  policy: PolicyConfig
): number | null {
  const cfg = policy.slotConfigs[type];
  if (!cfg || !cfg.isBookable) return null;
  if (type === 'Routine' && policy.enhancedRoutineGoal && cfg.enhancedTargetDays) {
    return cfg.enhancedTargetDays;
  }
  if (type === 'Wellness/PHA' && policy.enhancedWellnessGoal && cfg.enhancedTargetDays) {
    return cfg.enhancedTargetDays;
  }
  return cfg.atcTargetDays;
}

export function isBookableSlotType(type: SlotType): type is BookableApptType {
  return (BOOKABLE_TYPES as string[]).includes(type);
}

/**
 * Virtual / Telephone visits have shorter turnaround and require 0 physical exam rooms.
 */
export function getModalityAdjustedDuration(
  baseDuration: number,
  modality?: VisitModality
): number {
  if (!modality || modality === 'In-Person') return baseDuration;
  if (modality === 'Telephone') return Math.max(10, baseDuration - 5);
  // Video / DHA Connected Health
  return Math.max(15, baseDuration - 5);
}
