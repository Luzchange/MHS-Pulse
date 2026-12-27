export type ServiceBranch = 'Air Force' | 'Army' | 'Navy/USMC' | 'Space Force';
export type BranchFilter = 'Joint MTF' | ServiceBranch;

export type ClinicName =
  | 'Family Health'
  | 'Flight Medicine'
  | 'Pediatrics'
  | 'Physical Therapy'
  | 'Dental/Optometry';

export type ClinicScope = 'Entire MTF / Wing' | ClinicName;

export type VisitModality =
  | 'In-Person'
  | 'Video / DHA Connected Health'
  | 'Telephone';

export type ModalityFilter = 'All Modalities' | VisitModality;

export type ProviderRole =
  | 'MD/DO'
  | 'Flight Surgeon'
  | 'PA/NP'
  | 'IDC/Medic'
  | 'Med Tech';

export type BookableApptType =
  | 'Acute'
  | 'Routine'
  | 'Wellness/PHA'
  | 'Specialty/Proc'
  | 'Established/F/U'
  | 'Med Tech Task';

export type NonBookableSlotType =
  | 'Admin/Charting'
  | 'Military Duty/PT'
  | 'TDY/Leave'
  | 'Frozen/Hold';

export type SlotType = BookableApptType | NonBookableSlotType;

export type SlotStatus = 'booked' | 'open' | 'no_show' | 'completed' | 'blocked';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type ComplianceStatus = 'PASS' | 'WATCH' | 'BREACH';

export type ActiveView =
  | 'dashboard'
  | 'rollup'
  | 'schedule'
  | 'simulator'
  | 'audit'
  | 'feedback'
  | 'settings';

export type FeedbackCategory =
  | 'Bug / Glitch'
  | 'Wish-List Feature'
  | 'DHA Policy / Rule Update'
  | 'UI / Usability'
  | 'CSV Import Issue';

export type FeedbackUserRole =
  | 'GPM / 4A0'
  | 'MD/DO / Flight Surgeon'
  | 'PA/NP'
  | 'Med Tech / 4N0 / 68W / HM'
  | 'Commander / Leadership';

export type FeedbackPriority = 'Low' | 'Medium' | 'High — Blocks Workflow';

export type FeedbackStatus =
  | 'New'
  | 'Under Review'
  | 'Planned'
  | 'In Pilot'
  | 'Completed';

export interface FeedbackItem {
  id: string;
  title: string;
  description: string;
  category: FeedbackCategory;
  serviceBranchMtf: string;
  userRole: FeedbackUserRole;
  priority: FeedbackPriority;
  status: FeedbackStatus;
  votes: number;
  hasUpvoted: boolean;
  createdAt: string;
}

/**
 * Zero PHI / PII anonymized appointment & duty slot model.
 * Contains strictly operational metadata — no patient identifiers or clinical diagnoses.
 */
export interface AnonymizedSlot {
  slot_id: string;
  service_branch: ServiceBranch;
  provider_id: string;
  provider_role: ProviderRole;
  clinic: ClinicName;
  appt_type: SlotType;
  modality?: VisitModality; // Defined for bookable care slots
  duration_min: number;
  days_waited: number;
  status: SlotStatus;
  week_index: number; // 0..3 (4-week rolling window; 3 is current active template week)
  day_of_week: DayOfWeek;
  time_block: string; // e.g., '07:30', '08:00', ...
  duty_detail?: string;
}

export interface Provider {
  id: string;
  display_name: string;
  role: ProviderRole;
  service_branch: ServiceBranch;
  branch_code: string;
  clinic: ClinicName;
  paired_tech_id?: string;
  fte: number;
  active: boolean;
}

export interface ClinicConfig {
  clinic: ClinicName;
  usableExamRooms: number;
  avgLobbyWaitMin: number; // Compared against 30-min DHA lobby wait standard
  description: string;
}

export interface SlotTypeConfig {
  type: SlotType;
  label: string;
  shortLabel: string;
  isBookable: boolean;
  defaultDurationMin: number;
  atcTargetDays: number | null;
  enhancedTargetDays?: number | null;
  category: 'Direct Care' | 'Admin' | 'Readiness/Duty' | 'TDY/Leave' | 'Frozen';
  colorHex: string;
}

export interface BranchConfig {
  branch: ServiceBranch;
  shortCode: string;
  clinicCategories: string[];
  roleLabels: Record<ProviderRole, string>;
}

export type CognitiveLoadStatus = 'Sustainable' | 'Elevated' | 'Overload Risk';

export type SurgePresetId =
  | 'none'
  | 'flu_drive'
  | 'pha_blitz'
  | 'pre_deployment'
  | 'unit_down_day'
  | 'custom';

export interface ReadinessSurgeConfig {
  active: boolean;
  preset: SurgePresetId;
  durationDays: number;
  providersPulledPct: number;
  medTechsPulledPct: number;
}

export interface DataHygieneSummary {
  scorePct: number;
  totalRows: number;
  cleanRows: number;
  warningRows: number;
  quarantinedRows: number;
  sourceLabel: string;
  auditedAt: string;
}

export interface ValidationThresholds {
  minAcuteRatioPct: number;
  minAdminHoursPerWeek: number;
  maxFrozenPct: number;
  maxLobbyWaitMin: number;
  maxConsecutiveHighIntensity: number;
  minAdminBufferRatioPct: number;
}

export interface LeakageCostAssumptions {
  deferredPrimaryCareCost: number; // USD per deferred Acute / Routine visit
  deferredSpecialtyCost: number; // USD per deferred Specialty / Wellness visit
}

export interface PolicyConfig {
  enhancedRoutineGoal: boolean; // Routine 7d -> 3d
  enhancedWellnessGoal: boolean; // Wellness/PHA 28d -> 7d
  slotConfigs: Record<SlotType, SlotTypeConfig>;
  branchConfigs: Record<ServiceBranch, BranchConfig>;
  clinicConfigs: Record<ClinicName, ClinicConfig>;
  validation: ValidationThresholds;
  cognitiveWeights: Record<SlotType, number>;
  leakageCosts: LeakageCostAssumptions;
  weeklyDemandByType: Record<BookableApptType, number>;
}

export interface SimulatorParams {
  providerDelta: number;
  medTechDelta: number;
  routineDurationMin: number;
  acuteDurationMin: number;
  tdyLeavePct: number;
  noShowRatePct: number;
  demandSurgePct: number;
}

export interface AuditFinding {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
  category:
    | 'ATC Breach'
    | 'Frozen Slots'
    | 'Burnout Risk'
    | 'Slot Mismatch'
    | 'Team Pairing'
    | 'Exam Room Collision'
    | 'Clinician Overload'
    | 'Lobby Wait Breach';
  title: string;
  description: string;
  recommendation: string;
  providerId?: string;
  clinic?: ClinicName;
  targetDay?: DayOfWeek;
  targetTimeBlock?: string;
  affectedSlotsCount?: number;
  canAutoFix?: boolean;
  autoFixType?:
    | 'CONVERT_FROZEN_TO_ACUTE'
    | 'CONVERT_WELLNESS_TO_ACUTE'
    | 'RESTORE_ADMIN_FLOOR'
    | 'CONVERT_OVERFLOW_TO_VIRTUAL'
    | 'INSERT_CATCHUP_BUFFER';
  autoFixLabel?: string;
}

export interface AppState {
  version: number;
  facilityName: string;
  selectedBranch: BranchFilter;
  selectedClinic: ClinicScope;
  selectedModality: ModalityFilter;
  activeView: ActiveView;
  darkMode: boolean;
  showExtendedHours: boolean;
  lobbyOverrunVarianceMin: number;
  readinessSurge: ReadinessSurgeConfig;
  dataHygiene: DataHygieneSummary;
  feedbackItems: FeedbackItem[];
  providers: Provider[];
  slots: AnonymizedSlot[];
  policy: PolicyConfig;
}
