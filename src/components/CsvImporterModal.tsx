import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileWarning,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import {
  CLINIC_NAMES,
  STANDARD_DAYS,
  STANDARD_TIME_BLOCKS,
  isBookableSlotType,
} from '../data/dhaConfig';
import {
  AnonymizedSlot,
  ClinicName,
  ProviderRole,
  SlotStatus,
  SlotType,
  VisitModality,
} from '../types/mhs';

interface CsvImporterModalProps {
  open: boolean;
  onClose: () => void;
}

type TargetField =
  | 'appointment_type'
  | 'request_date'
  | 'appt_date'
  | 'start_time'
  | 'provider_id'
  | 'duration_min'
  | 'provider_role'
  | 'status'
  | 'clinic_name'
  | 'modality';

const TARGET_FIELDS: { key: TargetField; label: string; required?: boolean }[] = [
  { key: 'appointment_type', label: 'Appointment / Slot Type', required: true },
  { key: 'clinic_name', label: 'Clinic Name' },
  { key: 'provider_id', label: 'Provider ID (Anonymized)' },
  { key: 'provider_role', label: 'Provider Role' },
  { key: 'request_date', label: 'Request Date' },
  { key: 'appt_date', label: 'Appointment Date' },
  { key: 'start_time', label: 'Start Time (for Dup Check)' },
  { key: 'duration_min', label: 'Duration (min)' },
  { key: 'status', label: 'Slot Status' },
  { key: 'modality', label: 'Modality (In-Person/Video/Phone)' },
];

const PHI_HEADER_REGEX =
  /(patient|full_?name|first_?name|last_?name|fname|lname|\bname\b|ssn|social|dodid|dod_id|edipi|\bmrn\b|\bfin\b|dob|birth|phone|tel_num|address|street|email|diagnosis|icd|sponsor)/i;

const PHI_VALUE_SSN_REGEX = /\b\d{3}-\d{2}-\d{4}\b/;
const PHI_VALUE_DODID_REGEX = /\b\d{10}\b/;
const PHI_VALUE_EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

interface RowAuditResult {
  rowIndex: number; // 1-based data row
  disposition: 'clean' | 'warning' | 'quarantined';
  issueCategory?:
    | 'Impossible Date Logic'
    | 'Missing / Unmapped Fields'
    | 'Duplicate Slot Collision'
    | 'Stalled / Orphaned Queue';
  reason?: string;
  rawRow: string[];
}

function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };

  return { headers: parseLine(lines[0]), rows: lines.slice(1).map(parseLine) };
}

function isRecognizedApptType(raw: string): boolean {
  const v = raw.toLowerCase();
  return /(acute|urgent|sick|routine|pcm|well|pha|prev|spec|proc|flight|follow|est|f\/u|tech|imm|vital|triage|admin|chart|469|tdy|leave|froz|hold|block|duty|pt)/i.test(
    v
  );
}

function normalizeSlotType(raw: string): SlotType {
  const v = raw.toLowerCase();
  if (v.includes('acute') || v.includes('urgent') || v.includes('sick')) return 'Acute';
  if (v.includes('routine') || v.includes('pcm')) return 'Routine';
  if (v.includes('well') || v.includes('pha') || v.includes('prev')) return 'Wellness/PHA';
  if (v.includes('spec') || v.includes('proc') || v.includes('flight')) return 'Specialty/Proc';
  if (v.includes('follow') || v.includes('est') || v.includes('f/u')) return 'Established/F/U';
  if (v.includes('tech') || v.includes('imm') || v.includes('vital') || v.includes('triage')) {
    return 'Med Tech Task';
  }
  if (v.includes('admin') || v.includes('chart') || v.includes('469')) return 'Admin/Charting';
  if (v.includes('tdy') || v.includes('leave')) return 'TDY/Leave';
  if (v.includes('froz') || v.includes('hold') || v.includes('block')) return 'Frozen/Hold';
  if (v.includes('duty') || v.includes('pt')) return 'Military Duty/PT';
  return 'Routine';
}

function normalizeClinic(raw: string): ClinicName {
  const v = raw.toLowerCase();
  if (v.includes('flight') || v.includes('fomc') || v.includes('aero')) return 'Flight Medicine';
  if (v.includes('ped')) return 'Pediatrics';
  if (v.includes('phys') || v.includes('rehab') || v.includes('ortho')) return 'Physical Therapy';
  if (v.includes('dent') || v.includes('optom') || v.includes('vision')) return 'Dental/Optometry';
  return 'Family Health';
}

function normalizeRole(raw: string): ProviderRole {
  const v = raw.toLowerCase();
  if (v.includes('flight') || v.includes('48r')) return 'Flight Surgeon';
  if (v.includes('pa') || v.includes('np') || v.includes('65d') || v.includes('42g')) return 'PA/NP';
  if (v.includes('idc') || v.includes('idmt') || v.includes('8425')) return 'IDC/Medic';
  if (v.includes('tech') || v.includes('4n0') || v.includes('68w') || v.includes('hm')) {
    return 'Med Tech';
  }
  return 'MD/DO';
}

function normalizeStatus(raw: string): SlotStatus {
  const v = raw.toLowerCase();
  if (v.includes('no') && v.includes('show')) return 'no_show';
  if (v.includes('open') || v.includes('avail') || v.includes('pend')) return 'open';
  if (v.includes('comp') || v.includes('seen') || v.includes('checked')) return 'completed';
  if (v.includes('block') || v.includes('hold')) return 'blocked';
  return 'booked';
}

function normalizeModality(raw: string): VisitModality {
  const v = raw.toLowerCase();
  if (v.includes('video') || v.includes('virtual') || v.includes('connected') || v.includes('telehealth')) {
    return 'Video / DHA Connected Health';
  }
  if (v.includes('phone') || v.includes('tel') || v.includes('audio')) return 'Telephone';
  return 'In-Person';
}

function triggerDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const SAMPLE_DISCERN_AUDIT_CSV = [
  'provider_id,clinic_name,provider_role,appointment_type,modality,request_date,appt_date,start_time,duration_min,status',
  'prov-2,Family Health,MD/DO,Acute,In-Person,2026-12-20,2026-12-21,08:00,20,booked',
  'prov-2,Family Health,MD/DO,Acute,In-Person,2026-12-20,2026-12-21,08:00,20,booked',
  'prov-3,Family Health,PA/NP,Routine,Video / DHA Connected Health,2026-12-24,2026-12-20,09:00,20,booked',
  'prov-4,Family Health,MD/DO,Routine,In-Person,2026-12-01,2026-12-22,10:00,25,pending',
  'prov-1,Flight Medicine,Flight Surgeon,Specialty/Proc,In-Person,2026-10-20,2026-12-22,10:30,40,open',
  'prov-5,Flight Medicine,,Unmapped_Legacy_Code,Telephone,2026-12-18,2026-12-22,11:00,20,',
  'prov-10,Pediatrics,MD/DO,Acute,In-Person,2026-12-21,2026-12-22,08:30,20,booked',
  'prov-11,Physical Therapy,PA/NP,Specialty/Proc,In-Person,2026-12-10,2026-12-23,13:30,40,completed',
  'prov-6,Dental/Optometry,IDC/Medic,Wellness/PHA,In-Person,2026-12-12,2026-12-24,14:00,35,completed',
].join('\n');

export const CsvImporterModal: React.FC<CsvImporterModalProps> = ({ open, onClose }) => {
  const { state, importAnonymizedCsvSlots, setDataHygiene } = useMhs();
  const [fileName, setFileName] = useState<string>('');
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [blockedColumns, setBlockedColumns] = useState<{ header: string; reason: string }[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<TargetField, string>>>({});
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [isDragging, setIsDragging] = useState(false);
  const [autoCleaned, setAutoCleaned] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const safeHeaders = useMemo(() => {
    const blockedSet = new Set(blockedColumns.map((b) => b.header));
    return rawHeaders.filter((h) => !blockedSet.has(h));
  }, [rawHeaders, blockedColumns]);

  // Run Data Hygiene & "Unknown Queue" Auditor whenever rows or mapping change
  const auditReport = useMemo(() => {
    if (rawRows.length === 0 || rawHeaders.length === 0) return null;

    const colIdx = (field: TargetField) => {
      const h = mapping[field];
      return h ? rawHeaders.indexOf(h) : -1;
    };

    const idxType = colIdx('appointment_type');
    const idxRole = colIdx('provider_role');
    const idxReq = colIdx('request_date');
    const idxAppt = colIdx('appt_date');
    const idxTime = colIdx('start_time');
    const idxProv = colIdx('provider_id');
    const idxStatus = colIdx('status');

    const seenSlots = new Set<string>();
    const results: RowAuditResult[] = [];
    const nowMs = Date.parse('2026-12-27');

    rawRows.forEach((row, i) => {
      const rawType = idxType >= 0 ? (row[idxType] ?? '').trim() : '';
      const rawRole = idxRole >= 0 ? (row[idxRole] ?? '').trim() : '';
      const rawReq = idxReq >= 0 ? (row[idxReq] ?? '').trim() : '';
      const rawAppt = idxAppt >= 0 ? (row[idxAppt] ?? '').trim() : '';
      const rawTime = idxTime >= 0 ? (row[idxTime] ?? '').trim() : '';
      const rawProv = idxProv >= 0 ? (row[idxProv] ?? '').trim() : '';
      const rawStatus = idxStatus >= 0 ? (row[idxStatus] ?? '').trim() : '';

      // Rule 1: Impossible Date Logic (appt_date < request_date)
      const reqMs = rawReq ? Date.parse(rawReq) : NaN;
      const apptMs = rawAppt ? Date.parse(rawAppt) : NaN;
      if (!isNaN(reqMs) && !isNaN(apptMs) && apptMs < reqMs) {
        results.push({
          rowIndex: i + 1,
          disposition: 'quarantined',
          issueCategory: 'Impossible Date Logic',
          reason: `appt_date (${rawAppt}) precedes request_date (${rawReq})`,
          rawRow: row,
        });
        return;
      }

      // Rule 2: Duplicate Slot Collision (provider_id + date + start_time)
      if (rawProv && rawAppt && rawTime) {
        const dupKey = `${rawProv}|${rawAppt}|${rawTime}`;
        if (seenSlots.has(dupKey)) {
          results.push({
            rowIndex: i + 1,
            disposition: 'quarantined',
            issueCategory: 'Duplicate Slot Collision',
            reason: `Duplicate entry for (${rawProv} + ${rawAppt} + ${rawTime})`,
            rawRow: row,
          });
          return;
        }
        seenSlots.add(dupKey);
      }

      // Rule 3: Missing / Unmapped Fields
      if (!rawType) {
        results.push({
          rowIndex: i + 1,
          disposition: 'quarantined',
          issueCategory: 'Missing / Unmapped Fields',
          reason: 'Blank appointment_type field',
          rawRow: row,
        });
        return;
      }
      if (!isRecognizedApptType(rawType) || (idxRole >= 0 && !rawRole) || (idxStatus >= 0 && !rawStatus)) {
        const missingParts: string[] = [];
        if (!isRecognizedApptType(rawType)) missingParts.push(`unrecognized type "${rawType}"`);
        if (idxRole >= 0 && !rawRole) missingParts.push('blank provider_role');
        if (idxStatus >= 0 && !rawStatus) missingParts.push('blank status');
        results.push({
          rowIndex: i + 1,
          disposition: 'warning',
          issueCategory: 'Missing / Unmapped Fields',
          reason: missingParts.join(', '),
          rawRow: row,
        });
        return;
      }

      // Rule 4: Stalled / Orphaned Queue Items (>14d Acute/Routine or >45d Wellness/Specialty)
      const isPending =
        rawStatus.toLowerCase().includes('pend') ||
        rawStatus.toLowerCase().includes('open') ||
        rawStatus.toLowerCase().includes('queue') ||
        !rawAppt;
      if (isPending && !isNaN(reqMs)) {
        const refMs = !isNaN(apptMs) ? Math.max(nowMs, apptMs) : nowMs;
        const ageDays = Math.round((refMs - reqMs) / (1000 * 60 * 60 * 24));
        const normType = normalizeSlotType(rawType);
        const threshold =
          normType === 'Wellness/PHA' || normType === 'Specialty/Proc' ? 45 : 14;
        if (ageDays > threshold) {
          results.push({
            rowIndex: i + 1,
            disposition: 'warning',
            issueCategory: 'Stalled / Orphaned Queue',
            reason: `Pending ${normType} request aged ${ageDays}d (threshold > ${threshold}d)`,
            rawRow: row,
          });
          return;
        }
      }

      results.push({
        rowIndex: i + 1,
        disposition: 'clean',
        rawRow: row,
      });
    });

    const cleanRows = results.filter((r) => r.disposition === 'clean').length;
    const warningRows = results.filter((r) => r.disposition === 'warning').length;
    const quarantinedRows = results.filter((r) => r.disposition === 'quarantined').length;
    const scorePct = Math.round(
      ((cleanRows + warningRows * 0.5) / Math.max(1, results.length)) * 100
    );

    return {
      results,
      totalRows: results.length,
      cleanRows,
      warningRows,
      quarantinedRows,
      scorePct,
      issues: results.filter((r) => r.disposition !== 'clean'),
    };
  }, [rawRows, rawHeaders, mapping]);

  if (!open) return null;

  const processCsvContent = (text: string, name: string) => {
    const { headers, rows } = parseCsvText(text);
    setFileName(name);
    setRawHeaders(headers);
    setRawRows(rows);
    setAutoCleaned(false);
    setImportedCount(null);

    const blocked: { header: string; reason: string }[] = [];
    headers.forEach((h, colIdx) => {
      if (PHI_HEADER_REGEX.test(h)) {
        blocked.push({
          header: h,
          reason: 'Header matches restricted PHI/PII identifier pattern',
        });
        return;
      }
      const sampleVals = rows.slice(0, 25).map((r) => r[colIdx] ?? '');
      if (sampleVals.some((v) => PHI_VALUE_SSN_REGEX.test(v))) {
        blocked.push({ header: h, reason: 'Contains SSN-like pattern (XXX-XX-XXXX)' });
      } else if (sampleVals.some((v) => PHI_VALUE_DODID_REGEX.test(v))) {
        blocked.push({ header: h, reason: 'Contains 10-digit DODID/EDIPI-like number' });
      } else if (sampleVals.some((v) => PHI_VALUE_EMAIL_REGEX.test(v))) {
        blocked.push({ header: h, reason: 'Contains email / contact PII' });
      }
    });
    setBlockedColumns(blocked);

    const blockedSet = new Set(blocked.map((b) => b.header));
    const allowed = headers.filter((h) => !blockedSet.has(h));
    const findMatch = (regex: RegExp) => allowed.find((h) => regex.test(h));

    setMapping({
      appointment_type: findMatch(/(appt_?type|appointment_?type|slot_?type|type)/i),
      clinic_name: findMatch(/(clinic|location|mtf|unit|dept)/i),
      provider_id: findMatch(/(prov_?id|provider_?id|staff_?id)/i),
      provider_role: findMatch(/(role|specialty|provider_?type|cred)/i),
      duration_min: findMatch(/(dur|min|length)/i),
      request_date: findMatch(/(req|order|create|book_?date)/i),
      appt_date: findMatch(/(appt_?date|visit_?date|sched_?date)/i),
      start_time: findMatch(/(start_?time|time_?block|slot_?time|\btime\b)/i),
      status: findMatch(/(status|state|outcome)/i),
      modality: findMatch(/(mod|visit_?mode|virtual|channel|delivery)/i),
    });
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => processCsvContent(String(reader.result ?? ''), file.name);
    reader.readAsText(file);
  };

  const handleAutoFixDrop = () => {
    if (!auditReport) return;
    const surviving = auditReport.results
      .filter((r) => r.disposition !== 'quarantined')
      .map((r) => r.rawRow);
    setRawRows(surviving);
    setAutoCleaned(true);
  };

  const handleDownloadCleanCsv = () => {
    if (!auditReport) return;
    const safeIndices = safeHeaders.map((h) => rawHeaders.indexOf(h));
    const cleanRows = auditReport.results
      .filter((r) => r.disposition !== 'quarantined')
      .map((r) => safeIndices.map((idx) => r.rawRow[idx] ?? '').join(','));
    triggerDownload(
      [safeHeaders.join(','), ...cleanRows].join('\n'),
      'mhs-pulse-clean-anonymized.csv'
    );
  };

  const handleDownloadErrorReport = () => {
    if (!auditReport) return;
    const lines = [
      'row_number,disposition,issue_category,reason',
      ...auditReport.issues.map(
        (iss) =>
          `${iss.rowIndex},${iss.disposition},"${iss.issueCategory ?? ''}","${(iss.reason ?? '').replace(/"/g, "'")}"`
      ),
    ];
    triggerDownload(lines.join('\n'), 'mhs-pulse-data-hygiene-errors.csv');
  };

  const handleConfirmImport = () => {
    if (!mapping.appointment_type || !auditReport) return;

    const colIdx = (field: TargetField) => {
      const h = mapping[field];
      return h ? rawHeaders.indexOf(h) : -1;
    };

    const idxType = colIdx('appointment_type');
    const idxClinic = colIdx('clinic_name');
    const idxRole = colIdx('provider_role');
    const idxDur = colIdx('duration_min');
    const idxReq = colIdx('request_date');
    const idxAppt = colIdx('appt_date');
    const idxStatus = colIdx('status');
    const idxMod = colIdx('modality');
    const idxProv = colIdx('provider_id');
    const idxTime = colIdx('start_time');

    // Only import non-quarantined rows
    const validRows = auditReport.results
      .filter((r) => r.disposition !== 'quarantined')
      .map((r) => r.rawRow);

    const created: AnonymizedSlot[] = [];
    validRows.forEach((row, i) => {
      const rawType = idxType >= 0 ? row[idxType] ?? '' : '';
      const apptType = normalizeSlotType(rawType);
      const clinic: ClinicName =
        idxClinic >= 0 && row[idxClinic]
          ? normalizeClinic(row[idxClinic])
          : CLINIC_NAMES[i % CLINIC_NAMES.length];
      const role: ProviderRole =
        idxRole >= 0 && row[idxRole] ? normalizeRole(row[idxRole]) : 'MD/DO';

      const requestedProvId = idxProv >= 0 ? row[idxProv] : '';
      const matchedProvider =
        state.providers.find((p) => p.id === requestedProvId) ??
        state.providers.find((p) => p.active && p.clinic === clinic && p.role === role) ??
        state.providers.find((p) => p.active && p.clinic === clinic) ??
        state.providers[0];

      const baseDur = state.policy.slotConfigs[apptType].defaultDurationMin;
      const parsedDur = idxDur >= 0 ? parseInt(row[idxDur] ?? '', 10) : NaN;
      const durationMin =
        !isNaN(parsedDur) && parsedDur >= 5 && parsedDur <= 120 ? parsedDur : baseDur;

      let daysWaited = 1.0;
      if (idxReq >= 0 && idxAppt >= 0 && row[idxReq] && row[idxAppt]) {
        const d1 = Date.parse(row[idxReq]);
        const d2 = Date.parse(row[idxAppt]);
        if (!isNaN(d1) && !isNaN(d2)) {
          daysWaited = Math.max(0, Number(((d2 - d1) / (1000 * 60 * 60 * 24)).toFixed(1)));
        }
      }

      const isBookable = isBookableSlotType(apptType);
      const status: SlotStatus = isBookable
        ? idxStatus >= 0 && row[idxStatus]
          ? normalizeStatus(row[idxStatus])
          : 'booked'
        : 'blocked';
      const modality: VisitModality | undefined = isBookable
        ? idxMod >= 0 && row[idxMod]
          ? normalizeModality(row[idxMod])
          : 'In-Person'
        : undefined;

      const rawTime = idxTime >= 0 && row[idxTime] ? row[idxTime] : '';
      const timeBlock = STANDARD_TIME_BLOCKS.includes(rawTime)
        ? rawTime
        : STANDARD_TIME_BLOCKS[i % STANDARD_TIME_BLOCKS.length];

      created.push({
        slot_id: `CSV-W4-${Date.now()}-${String(i + 1).padStart(3, '0')}`,
        service_branch: matchedProvider.service_branch,
        provider_id: matchedProvider.id,
        provider_role: matchedProvider.role,
        clinic,
        appt_type: apptType,
        modality,
        duration_min: durationMin,
        days_waited: isBookable && status !== 'open' ? daysWaited : 0,
        status,
        week_index: 3,
        day_of_week: STANDARD_DAYS[i % STANDARD_DAYS.length],
        time_block: timeBlock,
      });
    });

    importAnonymizedCsvSlots(created, importMode);
    setDataHygiene({
      scorePct: auditReport.scorePct,
      totalRows: auditReport.totalRows,
      cleanRows: auditReport.cleanRows,
      warningRows: auditReport.warningRows,
      quarantinedRows: auditReport.quarantinedRows,
      sourceLabel: fileName || 'Uploaded Discern CSV',
      auditedAt: new Date().toISOString(),
    });
    setImportedCount(created.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FileSpreadsheet className="w-4 h-4 text-sky-500" />
              Anonymized Discern CSV Importer &amp; Data Hygiene Auditor
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pre-import PHI Guardrail + Queue Hygiene Scanner (Impossible Dates, Duplicates, Missing Fields, Stalled Queues)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close importer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Top Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4" /> Zero-PHI Client-Side Parser
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  processCsvContent(SAMPLE_DISCERN_AUDIT_CSV, 'sample-discern-audit-demo.csv')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" /> Load Demo Audit CSV
              </button>
              <button
                onClick={() =>
                  triggerDownload(SAMPLE_DISCERN_AUDIT_CSV, 'sample-discern-anonymized.csv')
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download Sample CSV
              </button>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
              isDragging
                ? 'border-sky-500 bg-sky-500/10'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60'
            }`}
          >
            <Upload className="w-6 h-6 mx-auto text-sky-500 mb-1.5" />
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {fileName
                ? `Loaded: ${fileName} (${rawRows.length} rows staged)`
                : 'Drag & drop a de-identified Discern / TRICARE Operations Center CSV here'}
            </div>
            <label className="mt-2 inline-block px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer">
              Browse CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* PHI Guardrail Scanner Report */}
          {blockedColumns.length > 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                PHI Guardrail Blocked &amp; Stripped {blockedColumns.length} Restricted Column(s)
              </div>
              <ul className="text-[11px] text-rose-700 dark:text-rose-300 space-y-0.5 pl-6 list-disc">
                {blockedColumns.map((b) => (
                  <li key={b.header}>
                    <span className="font-mono font-bold">{b.header}</span> — {b.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Data Hygiene & Unknown Queue Audit Summary */}
          {auditReport && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <FileWarning className="w-4 h-4 text-sky-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                    Pre-Import Data Hygiene &amp; Queue Audit
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      auditReport.scorePct >= 90
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : auditReport.scorePct >= 70
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    Hygiene Score: {auditReport.scorePct}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {auditReport.quarantinedRows > 0 && (
                    <button
                      onClick={handleAutoFixDrop}
                      className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                    >
                      Auto-Fix / Drop Invalid ({auditReport.quarantinedRows})
                    </button>
                  )}
                  <button
                    onClick={handleDownloadCleanCsv}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Download Clean CSV
                  </button>
                  {auditReport.issues.length > 0 && (
                    <button
                      onClick={handleDownloadErrorReport}
                      className="px-2.5 py-1 rounded-md border border-rose-500/30 bg-rose-500/10 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                    >
                      Download Error Report CSV
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-center">
                  <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300 font-semibold">
                    Clean Rows
                  </div>
                  <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {auditReport.cleanRows}
                  </div>
                </div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-center">
                  <div className="text-[10px] uppercase text-amber-700 dark:text-amber-300 font-semibold">
                    Warnings / Stalled Queue
                  </div>
                  <div className="text-lg font-bold text-amber-700 dark:text-amber-300">
                    {auditReport.warningRows}
                  </div>
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-center">
                  <div className="text-[10px] uppercase text-rose-700 dark:text-rose-300 font-semibold">
                    Quarantined / Blocked
                  </div>
                  <div className="text-lg font-bold text-rose-700 dark:text-rose-300">
                    {auditReport.quarantinedRows}
                  </div>
                </div>
              </div>

              {autoCleaned && (
                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Quarantined rows dropped. Only validated rows remain staged for import.
                </div>
              )}

              {auditReport.issues.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 text-[11px]">
                  {auditReport.issues.slice(0, 12).map((iss) => (
                    <div key={iss.rowIndex} className="px-3 py-1.5 flex items-center gap-2">
                      {iss.disposition === 'quarantined' ? (
                        <AlertOctagon className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className="font-mono text-slate-500 shrink-0">Row {iss.rowIndex}</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0">
                        [{iss.issueCategory}]
                      </span>
                      <span className="text-slate-600 dark:text-slate-400 truncate">
                        {iss.reason}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Column Mapping Step */}
          {rawHeaders.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Column Mapping ({safeHeaders.length} Safe Columns)
                </h3>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px]">
                  <button
                    onClick={() => setImportMode('append')}
                    className={`px-2.5 py-1 rounded font-semibold ${
                      importMode === 'append'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Append to Live Week
                  </button>
                  <button
                    onClick={() => setImportMode('replace')}
                    className={`px-2.5 py-1 rounded font-semibold ${
                      importMode === 'replace'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Replace Live Week
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TARGET_FIELDS.map((tf) => (
                  <div
                    key={tf.key}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2"
                  >
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {tf.label} {tf.required && <span className="text-rose-500">*</span>}
                    </label>
                    <select
                      value={mapping[tf.key] ?? ''}
                      onChange={(e) =>
                        setMapping((m) => ({
                          ...m,
                          [tf.key]: e.target.value || undefined,
                        }))
                      }
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="">— Skip / Auto-Default —</option>
                      {safeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {importedCount !== null && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Imported {importedCount} validated anonymized slots into Live Week 4 &amp; updated Commander Brief Data Hygiene Score!
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Close
          </button>
          <button
            disabled={!mapping.appointment_type || !auditReport}
            onClick={handleConfirmImport}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-semibold"
          >
            Import{' '}
            {auditReport
              ? `${auditReport.cleanRows + auditReport.warningRows} Validated Rows`
              : 'CSV'}
          </button>
        </div>
      </div>
    </div>
  );
};
