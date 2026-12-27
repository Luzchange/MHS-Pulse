import {
  AnonymizedSlot,
  DayOfWeek,
  FeedbackItem,
  Provider,
  SlotStatus,
  SlotType,
  VisitModality,
} from '../types/mhs';
import {
  DEFAULT_POLICY,
  DEFAULT_SLOT_CONFIGS,
  STANDARD_DAYS,
  STANDARD_TIME_BLOCKS,
  getModalityAdjustedDuration,
  isBookableSlotType,
} from './dhaConfig';

export const SEED_FACILITY_NAME = 'Joint Base Andrews–Walter Reed Annex (JMTF-Alpha)';

export const SEED_FEEDBACK_ITEMS: FeedbackItem[] = [
  {
    id: 'fb-101',
    title: 'Add Behavioral Health (BHOP) 45-min Intake Template Preset',
    description:
      'Primary Care Behavioral Health consultants need a dedicated 45-min initial intake and 30-min warm-handoff slot preset with cognitive load weight 1.6.',
    category: 'Wish-List Feature',
    serviceBranchMtf: 'Air Force · Family Health',
    userRole: 'GPM / 4A0',
    priority: 'High — Blocks Workflow',
    status: 'Planned',
    votes: 14,
    hasUpvoted: false,
    createdAt: '2026-12-21T14:20:00Z',
  },
  {
    id: 'fb-102',
    title: 'Auto-flag AF Form 469 / LIMDU Review Backlogs in Audit Center',
    description:
      'When Flight Surgeons have <3 hrs/wk of Admin/Charting, surface a specific reminder for overdue AF Form 469 mobility profile and flight waiver reviews.',
    category: 'DHA Policy / Rule Update',
    serviceBranchMtf: 'Air Force · Flight Medicine',
    userRole: 'MD/DO / Flight Surgeon',
    priority: 'Medium',
    status: 'In Pilot',
    votes: 11,
    hasUpvoted: false,
    createdAt: '2026-12-23T09:15:00Z',
  },
  {
    id: 'fb-103',
    title: 'Multi-Month Discern CSV Comparison for Seasonal PCS Trends',
    description:
      'Allow uploading two anonymized Discern CSV exports (e.g., May vs. July PCS peak) to compare Acute 24h and Routine 7d wait drift side by side.',
    category: 'CSV Import Issue',
    serviceBranchMtf: 'Army · Entire MTF / Wing',
    userRole: 'Commander / Leadership',
    priority: 'Medium',
    status: 'Under Review',
    votes: 9,
    hasUpvoted: false,
    createdAt: '2026-12-24T16:40:00Z',
  },
  {
    id: 'fb-104',
    title: 'Quick-Swap Weekend Sick-Call & Corpsman Coverage Blocks',
    description:
      'In Extended/Sat mode, let Med Techs and Navy HMs swap Saturday sick-call coverage blocks between two staff members with one click.',
    category: 'UI / Usability',
    serviceBranchMtf: 'Navy/USMC · Pediatrics',
    userRole: 'Med Tech / 4N0 / 68W / HM',
    priority: 'Low',
    status: 'New',
    votes: 6,
    hasUpvoted: false,
    createdAt: '2026-12-26T11:05:00Z',
  },
  {
    id: 'fb-105',
    title: 'One-Click Print/PDF Commander Stand-Up Brief',
    description:
      'Single-page readiness summary showing ATC %, 30-min lobby wait, and top 3 bottlenecks for Wing stand-up.',
    category: 'Wish-List Feature',
    serviceBranchMtf: 'Joint MTF · Entire MTF / Wing',
    userRole: 'Commander / Leadership',
    priority: 'High — Blocks Workflow',
    status: 'Completed',
    votes: 19,
    hasUpvoted: false,
    createdAt: '2026-12-18T08:30:00Z',
  },
];

export const SEED_PROVIDERS: Provider[] = [
  // Family Health (3 independent providers + 1 Med Tech, 2 exam rooms -> creates peak morning collision demo!)
  {
    id: 'prov-2',
    display_name: 'Maj R. Patel, DO',
    role: 'MD/DO',
    service_branch: 'Air Force',
    branch_code: '44F3',
    clinic: 'Family Health',
    paired_tech_id: 'prov-7',
    fte: 1.0,
    active: true,
  },
  {
    id: 'prov-3',
    display_name: 'CPT D. Smith, PA-C',
    role: 'PA/NP',
    service_branch: 'Army',
    branch_code: '65D',
    clinic: 'Family Health',
    paired_tech_id: 'prov-8',
    fte: 1.0,
    active: true,
  },
  {
    id: 'prov-4',
    display_name: 'CDR M. Alvarez, MD',
    role: 'MD/DO',
    service_branch: 'Navy/USMC',
    branch_code: 'MC-1600',
    clinic: 'Family Health',
    paired_tech_id: 'prov-9',
    fte: 1.0,
    active: true,
  },
  // Flight Medicine
  {
    id: 'prov-1',
    display_name: 'Lt Col E. Vance, MD',
    role: 'Flight Surgeon',
    service_branch: 'Air Force',
    branch_code: '48R3',
    clinic: 'Flight Medicine',
    paired_tech_id: 'prov-7',
    fte: 1.0,
    active: true,
  },
  {
    id: 'prov-5',
    display_name: 'Maj K. Chen, NP',
    role: 'PA/NP',
    service_branch: 'Space Force',
    branch_code: '46Y3',
    clinic: 'Flight Medicine',
    paired_tech_id: 'prov-7',
    fte: 1.0,
    active: true,
  },
  // Pediatrics
  {
    id: 'prov-10',
    display_name: 'LCDR S. Kim, MD',
    role: 'MD/DO',
    service_branch: 'Navy/USMC',
    branch_code: 'MC-16P0',
    clinic: 'Pediatrics',
    paired_tech_id: 'prov-9',
    fte: 1.0,
    active: true,
  },
  // Physical Therapy
  {
    id: 'prov-11',
    display_name: 'MAJ B. Torres, DPT',
    role: 'PA/NP',
    service_branch: 'Army',
    branch_code: '65B',
    clinic: 'Physical Therapy',
    paired_tech_id: 'prov-8',
    fte: 1.0,
    active: true,
  },
  // Dental/Optometry
  {
    id: 'prov-6',
    display_name: 'HM1 T. Brooks, IDC',
    role: 'IDC/Medic',
    service_branch: 'Navy/USMC',
    branch_code: 'HM-8425',
    clinic: 'Dental/Optometry',
    paired_tech_id: 'prov-9',
    fte: 1.0,
    active: true,
  },
  // Supporting Med Techs / Medics / Corpsmen
  {
    id: 'prov-7',
    display_name: 'SSgt L. Morales (4N0X1)',
    role: 'Med Tech',
    service_branch: 'Air Force',
    branch_code: '4N0X1',
    clinic: 'Flight Medicine',
    fte: 1.0,
    active: true,
  },
  {
    id: 'prov-8',
    display_name: 'SGT J. Kowalski (68W)',
    role: 'Med Tech',
    service_branch: 'Army',
    branch_code: '68W',
    clinic: 'Family Health',
    fte: 1.0,
    active: true,
  },
  {
    id: 'prov-9',
    display_name: 'HM2 S. Okafor (HM)',
    role: 'Med Tech',
    service_branch: 'Navy/USMC',
    branch_code: 'HM-0000',
    clinic: 'Pediatrics',
    fte: 1.0,
    active: true,
  },
];

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const DUTY_DETAILS: Record<string, string[]> = {
  'Admin/Charting': [
    'Charting / MHS GENESIS Inbox',
    'AF Form 469 / Profile & LIMDU Review',
    'MEB / PEB & LOD Package Review',
    'Lab & Referral Results Follow-Up',
  ],
  'Military Duty/PT': [
    'Unit PT / Physical Readiness',
    'Commander Call / Wing Stand-Up',
    'Deployment Readiness Training',
    'Squadron Medical Huddle',
  ],
  'TDY/Leave': ['TDY — Operational Support', 'Annual Leave / Permissive TDY'],
  'Frozen/Hold': [
    'Unapproved Hold — Needs GPM Review',
    'Legacy Blocked Template Slot',
  ],
};

function getTemplateSlotForProvider(
  provider: Provider,
  day: DayOfWeek,
  timeIdx: number
): SlotType {
  if (provider.role === 'Med Tech') {
    if (day === 'Wed' && (timeIdx === 0 || timeIdx === 1)) return 'Military Duty/PT';
    if (day === 'Fri' && timeIdx >= 14) return 'Admin/Charting';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (provider.id === 'prov-8' && day === 'Thu' && timeIdx >= 10 && timeIdx <= 12) {
      return 'Frozen/Hold';
    }
    return 'Med Tech Task';
  }

  // CPT D. Smith (Family Health) — excessive Frozen/Hold on Thu + low Acute
  if (provider.id === 'prov-3') {
    if (day === 'Thu' && timeIdx >= 4 && timeIdx <= 11) return 'Frozen/Hold';
    if (day === 'Mon' && timeIdx === 0) return 'Military Duty/PT';
    if (day === 'Fri' && timeIdx >= 13) return 'Admin/Charting';
    if (timeIdx === 8) return 'Admin/Charting';
    if (timeIdx === 1 || timeIdx === 2) return 'Acute';
    if (timeIdx >= 3 && timeIdx <= 6) return 'Wellness/PHA';
    if (timeIdx >= 9 && timeIdx <= 12) return 'Routine';
    return 'Established/F/U';
  }

  // Maj R. Patel (Family Health) — low Admin/Charting floor (burnout demo)
  if (provider.id === 'prov-2') {
    if (day === 'Wed' && (timeIdx === 0 || timeIdx === 1)) return 'Military Duty/PT';
    if (day === 'Fri' && timeIdx === 15) return 'Admin/Charting';
    if (day === 'Mon' && timeIdx === 15) return 'Admin/Charting';
    if (timeIdx <= 2) return 'Acute';
    if (timeIdx >= 3 && timeIdx <= 7) return 'Routine';
    if (timeIdx === 8 || timeIdx === 9) return 'Wellness/PHA';
    if (timeIdx >= 10 && timeIdx <= 12) return 'Routine';
    if (timeIdx === 13) return 'Acute';
    return 'Established/F/U';
  }

  // Lt Col Vance (Flight Medicine)
  if (provider.id === 'prov-1') {
    if (day === 'Fri' && timeIdx >= 9) return 'TDY/Leave';
    if (day === 'Tue' && (timeIdx === 0 || timeIdx === 1)) return 'Military Duty/PT';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (timeIdx === 0 || timeIdx === 1 || timeIdx === 9) return 'Acute';
    if (timeIdx === 2 || timeIdx === 3) return 'Specialty/Proc';
    if (timeIdx === 4 || timeIdx === 5) return 'Wellness/PHA';
    if (timeIdx >= 6 && timeIdx <= 7) return 'Routine';
    if (timeIdx >= 10 && timeIdx <= 12) return 'Routine';
    return 'Established/F/U';
  }

  // CDR Alvarez (Family Health)
  if (provider.id === 'prov-4') {
    if (day === 'Mon' && (timeIdx === 0 || timeIdx === 1)) return 'Military Duty/PT';
    if (day === 'Tue' && (timeIdx === 12 || timeIdx === 13 || timeIdx === 14)) return 'Frozen/Hold';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (timeIdx === 0 || timeIdx === 1 || timeIdx === 9) return 'Acute';
    if (timeIdx >= 2 && timeIdx <= 5) return 'Routine';
    if (timeIdx === 6 || timeIdx === 7) return 'Wellness/PHA';
    if (timeIdx === 10 || timeIdx === 11) return 'Specialty/Proc';
    return 'Established/F/U';
  }

  // Maj Chen (Flight Medicine) — heavy Wellness/PHA, light Acute
  if (provider.id === 'prov-5') {
    if (day === 'Wed' && timeIdx <= 1) return 'Military Duty/PT';
    if (day === 'Thu' && timeIdx >= 13) return 'TDY/Leave';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (timeIdx === 0) return 'Acute';
    if (timeIdx >= 1 && timeIdx <= 5) return 'Wellness/PHA';
    if (timeIdx >= 6 && timeIdx <= 11) return 'Routine';
    return 'Established/F/U';
  }

  // LCDR Kim (Pediatrics) — high Acute & Routine demand, some Frozen holds
  if (provider.id === 'prov-10') {
    if (day === 'Wed' && timeIdx <= 1) return 'Military Duty/PT';
    if (day === 'Fri' && timeIdx >= 12) return 'Frozen/Hold';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (timeIdx <= 2 || timeIdx === 9) return 'Acute';
    if (timeIdx >= 3 && timeIdx <= 7) return 'Routine';
    if (timeIdx >= 10 && timeIdx <= 12) return 'Wellness/PHA';
    return 'Established/F/U';
  }

  // MAJ Torres (Physical Therapy) — high Specialty/Proc + Follow-up
  if (provider.id === 'prov-11') {
    if (day === 'Tue' && timeIdx <= 1) return 'Military Duty/PT';
    if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
    if (timeIdx <= 1) return 'Acute';
    if (timeIdx >= 2 && timeIdx <= 7) return 'Specialty/Proc';
    if (timeIdx >= 9 && timeIdx <= 12) return 'Established/F/U';
    return 'Routine';
  }

  // HM1 Brooks (Dental/Optometry)
  if (day === 'Thu' && timeIdx <= 1) return 'Military Duty/PT';
  if (timeIdx === 8 || timeIdx === 15) return 'Admin/Charting';
  if (timeIdx <= 2 || timeIdx === 9) return 'Acute';
  if (timeIdx >= 3 && timeIdx <= 6) return 'Wellness/PHA';
  if (timeIdx >= 10 && timeIdx <= 13) return 'Specialty/Proc';
  return 'Routine';
}

function getDefaultModality(
  apptType: SlotType,
  clinic: Provider['clinic'],
  timeIdx: number,
  rand: number
): VisitModality | undefined {
  if (!isBookableSlotType(apptType)) return undefined;
  // Physical Therapy & Dental/Optometry are predominantly In-Person
  if (clinic === 'Dental/Optometry') return 'In-Person';
  if (clinic === 'Physical Therapy') {
    return apptType === 'Established/F/U' && rand < 0.35
      ? 'Video / DHA Connected Health'
      : 'In-Person';
  }
  // Keep peak morning slots (08:00-10:30) mostly In-Person so exam room collision alerts fire realistically
  if (timeIdx >= 1 && timeIdx <= 5) {
    return rand < 0.88 ? 'In-Person' : 'Video / DHA Connected Health';
  }
  if (apptType === 'Established/F/U') {
    if (rand < 0.45) return 'Telephone';
    if (rand < 0.8) return 'Video / DHA Connected Health';
    return 'In-Person';
  }
  if (apptType === 'Wellness/PHA') {
    if (rand < 0.35) return 'Video / DHA Connected Health';
    if (rand < 0.55) return 'Telephone';
    return 'In-Person';
  }
  if (apptType === 'Routine' && rand < 0.25) {
    return rand < 0.14 ? 'Video / DHA Connected Health' : 'Telephone';
  }
  return 'In-Person';
}

function generateWaitDays(
  apptType: SlotType,
  clinic: Provider['clinic'],
  weekIdx: number,
  rand: number
): number {
  const cfg = DEFAULT_SLOT_CONFIGS[apptType];
  if (!cfg.isBookable) return 0;

  const weekDrift = (weekIdx - 1) * 0.25;
  // Give Pediatrics & Physical Therapy distinct wait profiles so the Wing Heatmap shows varied green/amber/red!
  const clinicBoost =
    clinic === 'Pediatrics'
      ? 1.25
      : clinic === 'Physical Therapy'
      ? 1.35
      : clinic === 'Dental/Optometry'
      ? 0.85
      : 1.0;

  switch (apptType) {
    case 'Acute': {
      if (rand < 0.65) return Number((0.2 + rand * 0.8).toFixed(1));
      return Number(((1.3 + (rand - 0.65) * 4.8 + Math.max(0, weekDrift)) * clinicBoost).toFixed(1));
    }
    case 'Routine': {
      if (rand < 0.8) return Number(((2.0 + rand * 5.0 + weekDrift) * clinicBoost).toFixed(1));
      return Number(((7.5 + (rand - 0.8) * 20 + weekDrift) * clinicBoost).toFixed(1));
    }
    case 'Wellness/PHA': {
      return Number(((6.0 + rand * 18) * clinicBoost).toFixed(1));
    }
    case 'Specialty/Proc': {
      if (rand < 0.78) return Number(((11 + rand * 17) * clinicBoost).toFixed(1));
      return Number(((29 + (rand - 0.78) * 40) * clinicBoost).toFixed(1));
    }
    case 'Established/F/U': {
      return Number(((4 + rand * 12) * clinicBoost).toFixed(1));
    }
    case 'Med Tech Task': {
      return Number((0.4 + rand * 2.3).toFixed(1));
    }
    default:
      return 0;
  }
}

export function generateSeedSlots(providers: Provider[] = SEED_PROVIDERS): AnonymizedSlot[] {
  const slots: AnonymizedSlot[] = [];
  let counter = 1;

  for (let weekIdx = 0; weekIdx < 4; weekIdx++) {
    for (const provider of providers) {
      for (const day of STANDARD_DAYS) {
        for (let tIdx = 0; tIdx < STANDARD_TIME_BLOCKS.length; tIdx++) {
          const timeBlock = STANDARD_TIME_BLOCKS[tIdx];
          const apptType = getTemplateSlotForProvider(provider, day, tIdx);
          const cfg = DEFAULT_POLICY.slotConfigs[apptType];
          const rand = seededRand(counter * 17 + weekIdx * 31 + tIdx * 7);
          const modality = getDefaultModality(apptType, provider.clinic, tIdx, rand);

          let status: SlotStatus = 'blocked';
          if (cfg.isBookable) {
            if (weekIdx < 3) {
              if (rand < 0.068) status = 'no_show';
              else if (rand < 0.91) status = 'completed';
              else status = 'open';
            } else {
              if (rand < 0.065) status = 'no_show';
              else if (rand < 0.86) status = 'booked';
              else status = 'open';
            }
          }

          const daysWaited =
            cfg.isBookable && status !== 'open'
              ? generateWaitDays(apptType, provider.clinic, weekIdx, rand)
              : 0;

          const detailList = DUTY_DETAILS[apptType];
          const dutyDetail = detailList
            ? detailList[counter % detailList.length]
            : undefined;

          const durationMin = cfg.isBookable
            ? getModalityAdjustedDuration(cfg.defaultDurationMin, modality)
            : cfg.defaultDurationMin;

          slots.push({
            slot_id: `SLT-W${weekIdx + 1}-${String(counter).padStart(4, '0')}`,
            service_branch: provider.service_branch,
            provider_id: provider.id,
            provider_role: provider.role,
            clinic: provider.clinic,
            appt_type: apptType,
            modality,
            duration_min: durationMin,
            days_waited: daysWaited,
            status,
            week_index: weekIdx,
            day_of_week: day,
            time_block: timeBlock,
            duty_detail: dutyDetail,
          });
          counter++;
        }
      }
    }
  }

  return slots;
}
