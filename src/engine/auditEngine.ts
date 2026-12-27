import {
  AnonymizedSlot,
  AuditFinding,
  BranchFilter,
  ClinicScope,
  PolicyConfig,
  Provider,
} from '../types/mhs';
import {
  computeExamRoomCollisions,
  computeLobbyWaitCascade,
  computeProviderCognitiveLoad,
  computeProviderDutyBreakdown,
  computeSupplyDemand,
  computeTnaMetrics,
  filterProvidersByScope,
} from './analytics';

export function generateAuditFindings(
  slots: AnonymizedSlot[],
  allProviders: Provider[],
  branch: BranchFilter,
  policy: PolicyConfig,
  clinic: ClinicScope = 'Entire MTF / Wing',
  lobbyOverrunVarianceMin: number = 4
): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const providers = filterProvidersByScope(allProviders, branch, clinic);
  const dutyRows = computeProviderDutyBreakdown(slots, allProviders, branch, policy, clinic);
  const tnaMetrics = computeTnaMetrics(slots, allProviders, branch, policy, clinic);
  const supplyDemand = computeSupplyDemand(slots, allProviders, branch, policy, clinic);
  const collisions = computeExamRoomCollisions(slots, allProviders, branch, policy, clinic);
  const cognitiveRows = computeProviderCognitiveLoad(slots, allProviders, branch, policy, clinic);
  const lobbyCascade = computeLobbyWaitCascade(
    slots,
    allProviders,
    branch,
    policy,
    clinic,
    lobbyOverrunVarianceMin
  );

  const acuteTna = tnaMetrics.find((m) => m.apptType === 'Acute');
  const routineTna = tnaMetrics.find((m) => m.apptType === 'Routine');
  const acuteSd = supplyDemand.find((s) => s.apptType === 'Acute');
  const wellnessSd = supplyDemand.find((s) => s.apptType === 'Wellness/PHA');

  // 0. Exam Room Collisions (Group by clinic)
  const collisionsByClinic = new Map<string, typeof collisions>();
  for (const col of collisions) {
    const arr = collisionsByClinic.get(col.clinic) ?? [];
    arr.push(col);
    collisionsByClinic.set(col.clinic, arr);
  }
  for (const [clinicName, list] of collisionsByClinic.entries()) {
    const maxOverflow = Math.max(...list.map((c) => c.overflowCount));
    const sample = list[0];
    findings.push({
      id: `room-collision-${clinicName}`,
      severity: maxOverflow >= 2 || list.length >= 6 ? 'CRITICAL' : 'HIGH',
      category: 'Exam Room Collision',
      clinic: sample.clinic,
      title: `${clinicName}: ${list.length} Exam Room Collision block(s) detected`,
      description: `Simultaneous In-Person providers exceed ${sample.usableExamRooms} usable exam room(s) (e.g., ${sample.day} ${sample.timeBlock}: ${sample.inPersonCount} providers scheduled In-Person).`,
      recommendation: `Convert overflow In-Person blocks to Video (DHA Connected Health) or Telephone visits, or stagger start times across underutilized afternoon blocks.`,
      affectedSlotsCount: list.length,
      canAutoFix: true,
      autoFixType: 'CONVERT_OVERFLOW_TO_VIRTUAL',
      autoFixLabel: 'Convert Overflow -> Virtual',
    });
  }

  // 1. Excessive Frozen/Hold slots per provider
  for (const row of dutyRows) {
    if (row.frozenPct > policy.validation.maxFrozenPct) {
      const providerSlots = slots.filter(
        (s) =>
          s.week_index === 3 &&
          s.provider_id === row.providerId &&
          s.appt_type === 'Frozen/Hold'
      );
      const acuteWaitText = acuteTna
        ? `while clinic Acute TNA is ${acuteTna.tnaDays} days (target <= ${acuteTna.targetDays}d)`
        : '';
      findings.push({
        id: `frozen-${row.providerId}`,
        severity: acuteTna && acuteTna.status === 'BREACH' ? 'CRITICAL' : 'HIGH',
        category: 'Frozen Slots',
        clinic: row.clinic,
        title: `${row.name} (${row.role}) has ${row.frozenPct}% Frozen/Hold slots`,
        description: `${providerSlots.length} template blocks (${row.frozenHrs} hrs/wk) are frozen above the ${policy.validation.maxFrozenPct}% DHA GPM cap ${acuteWaitText}.`,
        recommendation: `Convert ${Math.min(4, providerSlots.length)} frozen slots to same-day Acute appointments to restore 24-hour ATC compliance.`,
        providerId: row.providerId,
        affectedSlotsCount: providerSlots.length,
        canAutoFix: true,
        autoFixType: 'CONVERT_FROZEN_TO_ACUTE',
        autoFixLabel: `Convert ${Math.min(4, providerSlots.length)} Frozen -> Acute`,
      });
    }
  }

  // 2. Slot Mismatch: Wellness over-allocated while Acute is in deficit
  if (
    acuteSd &&
    wellnessSd &&
    acuteSd.mismatchFlag === 'DEFICIT' &&
    wellnessSd.mismatchFlag === 'SURPLUS'
  ) {
    findings.push({
      id: 'mismatch-wellness-acute',
      severity: 'HIGH',
      category: 'Slot Mismatch',
      title: 'Supply Mismatch: Wellness/PHA over-allocated while Acute is short',
      description: `Wellness/PHA has +${wellnessSd.delta} surplus slots/wk (${wellnessSd.supply} vs ${wellnessSd.demand} demand), while Acute is short by ${Math.abs(acuteSd.delta)} slots/wk.`,
      recommendation: `Reallocate 4 Wellness/PHA template blocks across PCMH providers into same-day Acute slots to close the 24-hour access gap.`,
      affectedSlotsCount: Math.min(4, wellnessSd.delta),
      canAutoFix: true,
      autoFixType: 'CONVERT_WELLNESS_TO_ACUTE',
      autoFixLabel: 'Reallocate 4 Wellness -> Acute',
    });
  }

  // 3. Burnout Protection: Admin/Charting floor check
  for (const row of dutyRows) {
    if (row.role === 'Med Tech') continue;
    if (row.adminHrs < policy.validation.minAdminHoursPerWeek) {
      findings.push({
        id: `burnout-${row.providerId}`,
        severity: 'HIGH',
        category: 'Burnout Risk',
        clinic: row.clinic,
        title: `Burnout Risk: ${row.name} below Admin/Charting floor`,
        description: `Only ${row.adminHrs} hrs/wk allocated to Admin/Charting & Profile/AF469 reviews (policy minimum: ${policy.validation.minAdminHoursPerWeek} hrs/wk).`,
        recommendation: `Protect at least 2 additional 30-min Admin/Charting blocks to prevent MHS GENESIS pajama-time burnout and delayed LIMDU/LOD reviews.`,
        providerId: row.providerId,
        canAutoFix: true,
        autoFixType: 'RESTORE_ADMIN_FLOOR',
        autoFixLabel: 'Add 2 Admin Blocks',
      });
    }
  }

  // 3b. Protect Clinician Capacity (Cognitive Load / Streak Overload)
  for (const cog of cognitiveRows) {
    if (cog.status === 'Overload Risk') {
      const slotHint =
        cog.suggestedBufferDay && cog.suggestedBufferTimeBlock
          ? `${cog.suggestedBufferDay} ${cog.suggestedBufferTimeBlock}`
          : 'mid-morning 10:30';
      findings.push({
        id: `cognitive-${cog.providerId}`,
        severity: 'HIGH',
        category: 'Clinician Overload',
        clinic: cog.clinic,
        providerId: cog.providerId,
        targetDay: cog.suggestedBufferDay,
        targetTimeBlock: cog.suggestedBufferTimeBlock,
        title: `Protect Clinician Capacity: ${cog.name} (${cog.status})`,
        description: `${cog.overloadReason ?? 'Sustained cognitive overload detected'} · Daily Load Index: ${cog.avgDailyCognitiveLoad} · Admin Buffer: ${cog.adminBufferRatioPct}%.`,
        recommendation: `Convert ${slotHint} to a protected 20-minute Admin/Charting catch-up block to break the high-intensity streak and prevent burnout.`,
        canAutoFix: Boolean(cog.suggestedBufferDay && cog.suggestedBufferTimeBlock),
        autoFixType: 'INSERT_CATCHUP_BUFFER',
        autoFixLabel: `Insert 20m Buffer (${slotHint})`,
      });
    }
  }

  // 3c. 30-Minute In-Clinic Lobby Wait Cascade Breach
  if (lobbyCascade.status !== 'PASS') {
    findings.push({
      id: `lobby-wait-${clinic}`,
      severity: lobbyCascade.status === 'BREACH' ? 'HIGH' : 'MEDIUM',
      category: 'Lobby Wait Breach',
      title: `30-Min Lobby Wait Alert: Peak ${lobbyCascade.peakWaitMin}m at ${lobbyCascade.peakTimeBlock} (P90: ${lobbyCascade.p90LobbyWaitMin}m)`,
      description: `Schedule cascade overruns (+${lobbyOverrunVarianceMin}m/visit) push ${lobbyCascade.exceeds30MinBlocks} intraday time block(s) past the 30-minute TRICARE Prime lobby standard.`,
      recommendation: `Insert a mid-morning 15–20 min catch-up / flex buffer around ${lobbyCascade.suggestedCatchUpBlock} or convert high-variance follow-ups to Virtual/Telephone.`,
    });
  }

  // 4. Low Acute ratio
  for (const row of dutyRows) {
    if (row.role === 'Med Tech') continue;
    if (row.acuteRatioPct < policy.validation.minAcuteRatioPct) {
      findings.push({
        id: `acute-ratio-${row.providerId}`,
        severity: 'MEDIUM',
        category: 'ATC Breach',
        clinic: row.clinic,
        title: `Low Acute Slot Ratio: ${row.name} (${row.acuteRatioPct}%)`,
        description: `Acute slots represent ${row.acuteRatioPct}% of bookable care, below the ${policy.validation.minAcuteRatioPct}% clinic readiness floor required to absorb same-day sick call.`,
        recommendation: `Increase same-day Acute template blocks by 2–3 slots/week to reduce urgent care leakage.`,
        providerId: row.providerId,
      });
    }
  }

  // 5. Routine ATC check
  if (routineTna && routineTna.status !== 'PASS') {
    findings.push({
      id: 'routine-atc-watch',
      severity: routineTna.status === 'BREACH' ? 'CRITICAL' : 'MEDIUM',
      category: 'ATC Breach',
      title: `Routine Primary Care TNA is ${routineTna.tnaDays}d (Target <= ${routineTna.targetDays}d)`,
      description: `Routine compliance is ${routineTna.compliancePct}% under ${policy.enhancedRoutineGoal ? 'DHA Enhanced 3-Day' : 'Standard 7-Day'} policy.`,
      recommendation: `Use the What-If Simulator to evaluate 20-min Routine standardization or adding Med Tech intake support.`,
    });
  }

  // 6. Role-Aware Pairing check
  const activeTechIds = new Set(
    providers.filter((p) => p.role === 'Med Tech').map((p) => p.id)
  );
  const unpaired = providers.filter(
    (p) => p.role !== 'Med Tech' && (!p.paired_tech_id || !activeTechIds.has(p.paired_tech_id))
  );
  if (unpaired.length > 0) {
    findings.push({
      id: 'team-pairing-gap',
      severity: 'INFO',
      category: 'Team Pairing',
      title: `${unpaired.length} provider(s) lack an active Med Tech / Corpsman pairing`,
      description: `${unpaired.map((p) => p.display_name).join(', ')} are not paired with an active Med Tech/Medic/HM in this scope.`,
      recommendation: `Assign a supporting Med Tech in the Schedule Builder to offload vitals, immunizations, and intake screening.`,
    });
  }

  const severityRank: Record<AuditFinding['severity'], number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    INFO: 3,
  };
  return findings.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}
