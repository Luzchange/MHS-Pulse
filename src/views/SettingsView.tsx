import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Settings,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import {
  ALL_SLOT_TYPES,
  CLINIC_NAMES,
  PROVIDER_ROLES,
  SERVICE_BRANCHES,
} from '../data/dhaConfig';
import { ClinicName, ProviderRole, ServiceBranch, SlotType } from '../types/mhs';

export const SettingsView: React.FC = () => {
  const {
    state,
    updatePolicy,
    toggleEnhancedRoutine,
    toggleEnhancedWellness,
    toggleProviderActive,
    exportStateJson,
    importStateJson,
  } = useMhs();

  const [importStatus, setImportStatus] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);

  const handleSlotConfigChange = (
    type: SlotType,
    field: 'defaultDurationMin' | 'atcTargetDays',
    value: number
  ) => {
    updatePolicy((prev) => ({
      ...prev,
      slotConfigs: {
        ...prev.slotConfigs,
        [type]: {
          ...prev.slotConfigs[type],
          [field]: value,
        },
      },
    }));
  };

  const handleValidationChange = (
    field:
      | 'minAcuteRatioPct'
      | 'minAdminHoursPerWeek'
      | 'maxFrozenPct'
      | 'maxConsecutiveHighIntensity'
      | 'minAdminBufferRatioPct',
    value: number
  ) => {
    updatePolicy((prev) => ({
      ...prev,
      validation: {
        ...prev.validation,
        [field]: value,
      },
    }));
  };

  const handleCognitiveWeightChange = (type: SlotType, value: number) => {
    updatePolicy((prev) => ({
      ...prev,
      cognitiveWeights: {
        ...prev.cognitiveWeights,
        [type]: Math.max(0, Number(value.toFixed(1))),
      },
    }));
  };

  const handleBranchRoleLabelChange = (
    branch: ServiceBranch,
    role: ProviderRole,
    label: string
  ) => {
    updatePolicy((prev) => ({
      ...prev,
      branchConfigs: {
        ...prev.branchConfigs,
        [branch]: {
          ...prev.branchConfigs[branch],
          roleLabels: {
            ...prev.branchConfigs[branch].roleLabels,
            [role]: label,
          },
        },
      },
    }));
  };

  const handleClinicConfigChange = (
    clinic: ClinicName,
    field: 'usableExamRooms' | 'avgLobbyWaitMin',
    value: number
  ) => {
    updatePolicy((prev) => ({
      ...prev,
      clinicConfigs: {
        ...prev.clinicConfigs,
        [clinic]: {
          ...prev.clinicConfigs[clinic],
          [field]: Math.max(1, value),
        },
      },
    }));
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const res = importStateJson(text);
      if (res.ok) {
        setImportStatus({ type: 'ok', msg: `Imported "${file.name}" successfully.` });
      } else {
        setImportStatus({ type: 'err', msg: res.error ?? 'Import failed.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([exportStateJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mhs-pulse-full-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-sky-500" />
            Settings &amp; Local MTF Policy Manager
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Customize DHA ATC thresholds, slot durations, burnout guardrails, and branch-specific role labels in real time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-sky-500" /> Export JSON State
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Import JSON State
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {importStatus && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
            importStatus.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{importStatus.msg}</span>
        </div>
      )}

      {/* DHA Enhanced Goals & Validation Guardrails */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-500" />
            DHA Access-to-Care Goal Mode
          </h2>
          <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                DHA Enhanced Routine Goal (&le; 3 Days)
              </div>
              <div className="text-[11px] text-slate-500">
                Tightens Routine Primary Care threshold from standard 7 calendar days to 3 days
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.policy.enhancedRoutineGoal}
              onChange={toggleEnhancedRoutine}
              className="w-4 h-4 accent-sky-600"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                DHA Enhanced Wellness / PHA Goal (&le; 7 Days)
              </div>
              <div className="text-[11px] text-slate-500">
                Tightens Wellness / Preventive / PHA threshold from standard 28 days to 7 days
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.policy.enhancedWellnessGoal}
              onChange={toggleEnhancedWellness}
              className="w-4 h-4 accent-sky-600"
            />
          </label>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Template Guardrail &amp; Burnout Thresholds
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Min Acute Ratio (%)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={state.policy.validation.minAcuteRatioPct}
                onChange={(e) =>
                  handleValidationChange('minAcuteRatioPct', Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Admin Floor (hrs/wk)
              </label>
              <input
                type="number"
                min={1}
                max={12}
                step={0.5}
                value={state.policy.validation.minAdminHoursPerWeek}
                onChange={(e) =>
                  handleValidationChange('minAdminHoursPerWeek', Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Max Frozen Cap (%)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={state.policy.validation.maxFrozenPct}
                onChange={(e) =>
                  handleValidationChange('maxFrozenPct', Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Max High-Intensity Streak
              </label>
              <input
                type="number"
                min={3}
                max={12}
                value={state.policy.validation.maxConsecutiveHighIntensity}
                onChange={(e) =>
                  handleValidationChange('maxConsecutiveHighIntensity', Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Min Admin Buffer (%)
              </label>
              <input
                type="number"
                min={5}
                max={30}
                value={state.policy.validation.minAdminBufferRatioPct}
                onChange={(e) =>
                  handleValidationChange('minAdminBufferRatioPct', Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Changes immediately update real-time Schedule Builder warnings and GPM Audit Engine findings.
          </p>
        </div>
      </div>

      {/* Clinic Physical Exam Rooms & 30-Min Lobby Wait Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Clinic Exam Room Capacity &amp; 30-Min Lobby Wait Settings
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Clinic / Flight</th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5">Usable Exam Rooms</th>
                <th className="px-4 py-2.5">Avg Lobby Wait (min)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {CLINIC_NAMES.map((c) => {
                const cfg = state.policy.clinicConfigs[c];
                return (
                  <tr key={c}>
                    <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white">
                      {c}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                      {cfg.description}
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={cfg.usableExamRooms}
                        onChange={(e) =>
                          handleClinicConfigChange(
                            c,
                            'usableExamRooms',
                            Number(e.target.value)
                          )
                        }
                        className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={5}
                        max={90}
                        value={cfg.avgLobbyWaitMin}
                        onChange={(e) =>
                          handleClinicConfigChange(
                            c,
                            'avgLobbyWaitMin',
                            Number(e.target.value)
                          )
                        }
                        className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slot Types, Durations & ATC Thresholds Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Slot Types, Default Durations &amp; ATC Target Thresholds
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5">Slot Type</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Bookable</th>
                <th className="px-4 py-2.5">Default Duration (min)</th>
                <th className="px-4 py-2.5">Standard ATC Target (days)</th>
                <th className="px-4 py-2.5">Cognitive Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {ALL_SLOT_TYPES.map((type) => {
                const cfg = state.policy.slotConfigs[type];
                return (
                  <tr key={type}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: cfg.colorHex }}
                      />
                      {cfg.label}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                      {cfg.category}
                    </td>
                    <td className="px-4 py-2.5">
                      {cfg.isBookable ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                          Direct Care
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                          Non-Bookable
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={5}
                        max={90}
                        step={5}
                        value={cfg.defaultDurationMin}
                        onChange={(e) =>
                          handleSlotConfigChange(
                            type,
                            'defaultDurationMin',
                            Math.max(5, Number(e.target.value))
                          )
                        }
                        className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono text-slate-900 dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      {cfg.isBookable ? (
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={cfg.atcTargetDays ?? 7}
                          onChange={(e) =>
                            handleSlotConfigChange(
                              type,
                              'atcTargetDays',
                              Math.max(1, Number(e.target.value))
                            )
                          }
                          className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono text-slate-900 dark:text-white"
                        />
                      ) : (
                        <span className="text-slate-400">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={0}
                        max={3}
                        step={0.1}
                        value={state.policy.cognitiveWeights[type] ?? 0}
                        onChange={(e) =>
                          handleCognitiveWeightChange(type, Number(e.target.value))
                        }
                        className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono text-slate-900 dark:text-white"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Service Branch Role Labels */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Joint Service Branch Role Nomenclature (AFSC / MOS / Rating)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">Branch</th>
                {PROVIDER_ROLES.map((r) => (
                  <th key={r} className="px-3 py-2.5">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {SERVICE_BRANCHES.map((b) => (
                <tr key={b}>
                  <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {b}
                  </td>
                  {PROVIDER_ROLES.map((r) => (
                    <td key={r} className="px-3 py-2">
                      <input
                        type="text"
                        value={state.policy.branchConfigs[b].roleLabels[r]}
                        onChange={(e) =>
                          handleBranchRoleLabelChange(b, r, e.target.value)
                        }
                        className="w-full min-w-[140px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provider Roster Activation */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-500" />
          Active Clinic Roster ({state.providers.filter((p) => p.active).length} / {state.providers.length} Active)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {state.providers.map((p) => (
            <label
              key={p.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {p.display_name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {p.service_branch} · {p.role} ({p.branch_code})
                </div>
              </div>
              <input
                type="checkbox"
                checked={p.active}
                onChange={() => toggleProviderActive(p.id)}
                className="w-4 h-4 accent-sky-600 shrink-0"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
