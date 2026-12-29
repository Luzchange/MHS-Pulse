import React, { useState } from 'react';
import {
  Calendar,
  ClipboardCheck,
  Compass,
  FileText,
  Grid,
  LayoutDashboard,
  MessageSquarePlus,
  Moon,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Sun,
  Zap,
} from 'lucide-react';
import { MhsProvider, useMhs } from './context/MhsContext';
import { ActiveView, BranchFilter, ClinicScope } from './types/mhs';
import { CLINIC_NAMES } from './data/dhaConfig';
import { DashboardView } from './views/DashboardView';
import { WingRollupView } from './views/WingRollupView';
import { ScheduleBuilderView } from './views/ScheduleBuilderView';
import { SimulatorView } from './views/SimulatorView';
import { AuditCenterView } from './views/AuditCenterView';
import { FeedbackView } from './views/FeedbackView';
import { SettingsView } from './views/SettingsView';
import { DemoTourModal } from './components/DemoTourModal';
import { CommanderBriefModal } from './components/CommanderBriefModal';
import { MhsPulseIcon } from './components/MhsPulseIcon';

const BRANCH_OPTIONS: BranchFilter[] = [
  'Joint MTF',
  'Air Force',
  'Army',
  'Navy/USMC',
  'Space Force',
];

const CLINIC_SCOPE_OPTIONS: ClinicScope[] = ['Entire MTF / Wing', ...CLINIC_NAMES];

const NAV_ITEMS: {
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { id: 'rollup', label: 'Wing Rollup & Leakage', icon: Grid },
  { id: 'schedule', label: 'Schedule Builder', icon: Calendar },
  { id: 'simulator', label: 'What-If Simulator', icon: Sliders },
  { id: 'audit', label: 'GPM Audit & Brief', icon: ClipboardCheck },
  { id: 'feedback', label: 'Feedback & Wish List', icon: MessageSquarePlus },
  { id: 'settings', label: 'Settings & Policy', icon: Settings },
];

const MhsPulseShell: React.FC = () => {
  const {
    state,
    setActiveView,
    setSelectedBranch,
    setSelectedClinic,
    toggleDarkMode,
    toggleEnhancedRoutine,
    resetToBaseline,
    auditFindings,
  } = useMhs();

  const [tourOpen, setTourOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);

  const highAuditCount = auditFindings.filter(
    (f) => f.severity === 'CRITICAL' || f.severity === 'HIGH'
  ).length;

  const handleReset = () => {
    resetToBaseline();
    setResetToast(true);
    setTimeout(() => setResetToast(false), 3000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Command Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <MhsPulseIcon size={34} variant="color" className="shrink-0 drop-shadow-sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
                  MHS Pulse
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" /> Zero PHI
                </span>
              </div>
              <div className="hidden xl:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Joint DHA Provider Scheduling &amp; Access-to-Care Optimization
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Multi-Clinic Scope Selector */}
            <select
              aria-label="Filter by Clinic Scope"
              value={state.selectedClinic}
              onChange={(e) => setSelectedClinic(e.target.value as ClinicScope)}
              className="rounded-lg border border-indigo-300 dark:border-indigo-700/70 bg-indigo-50/70 dark:bg-indigo-950/50 px-2.5 py-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CLINIC_SCOPE_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Joint Service Branch Selector */}
            <select
              aria-label="Filter by Service Branch"
              value={state.selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value as BranchFilter)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {BRANCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            {/* Enhanced 3-Day Routine Toggle */}
            <button
              onClick={toggleEnhancedRoutine}
              title="Toggle DHA Enhanced 3-Day Routine Goal (Standard: 7 Days)"
              className={`hidden 2xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                state.policy.enhancedRoutineGoal
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {state.policy.enhancedRoutineGoal ? 'Enhanced 3d' : 'Standard 7d'}
            </button>

            {/* One-Click Commander Stand-Up Brief */}
            <button
              onClick={() => setBriefOpen(true)}
              title="Open Print/PDF Executive Commander Stand-Up Brief"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Commander Brief</span>
            </button>

            {/* Quick Suggest a Feature Button */}
            <button
              onClick={() => setActiveView('feedback')}
              title="Suggest a Feature or Submit Feedback"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                state.activeView === 'feedback'
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Suggest a Feature</span>
            </button>

            {/* Demo Tour */}
            <button
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Tour</span>
            </button>

            {/* Quick Reset */}
            <button
              onClick={handleReset}
              title="Reset to baseline synthetic Joint MTF data"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Reset</span>
            </button>

            {/* Dark/Light Mode */}
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle color theme"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {state.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="max-w-[1600px] mx-auto px-4 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = state.activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.id === 'audit' && highAuditCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                    {highAuditCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content (hidden when printing the Executive Brief modal) */}
      <main
        className={`flex-1 max-w-[1600px] w-full mx-auto px-4 py-6 ${
          briefOpen ? 'print:hidden' : ''
        }`}
      >
        {resetToast && (
          <div className="no-print mb-4 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
            Baseline synthetic Joint MTF multi-clinic schedule and DHA policy rules restored.
          </div>
        )}

        {state.activeView === 'dashboard' && <DashboardView />}
        {state.activeView === 'rollup' && <WingRollupView />}
        {state.activeView === 'schedule' && <ScheduleBuilderView />}
        {state.activeView === 'simulator' && <SimulatorView />}
        {state.activeView === 'audit' && <AuditCenterView />}
        {state.activeView === 'feedback' && <FeedbackView />}
        {state.activeView === 'settings' && <SettingsView />}
      </main>

      {/* Footer & Official Disclaimer */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/80 py-3.5 px-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
        <div className="max-w-[1400px] mx-auto space-y-1">
          <div className="font-semibold text-slate-700 dark:text-slate-300">
            Military Health System — Provider Utilization, Load &amp; Scheduling Engine (MHS Pulse) · Developed by <span className="text-sky-600 dark:text-sky-400">Guru</span>
          </div>
          <p className="leading-relaxed">
            <strong>NO PHI / PII:</strong> This application uses strictly anonymized operational slot data for scheduling and capacity modeling—do not enter patient names, SSNs, DODIDs, MRNs, or clinical diagnoses.{' '}
            <strong>NO OFFICIAL ENDORSEMENT:</strong> Independent, unclassified planning tool; no endorsement by the U.S. Air Force, U.S. Army, U.S. Navy, U.S. Marine Corps, U.S. Space Force, Defense Health Agency (DHA), or Department of Defense (DoD) is intended or implied.
          </p>
        </div>
      </footer>

      <DemoTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onNavigate={(v) => setActiveView(v)}
      />

      <CommanderBriefModal
        open={briefOpen}
        onClose={() => setBriefOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <MhsProvider>
      <MhsPulseShell />
    </MhsProvider>
  );
}
