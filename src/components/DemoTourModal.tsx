import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { ActiveView } from '../types/mhs';

interface DemoTourModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: ActiveView) => void;
}

const STEPS: {
  title: string;
  subtitle: string;
  body: string;
  view: ActiveView;
  icon: React.ReactNode;
}[] = [
  {
    title: '1. Zero-PHI Executive ATC Dashboard',
    subtitle: 'Spot 24-hr Acute & 7-day Routine breaches in seconds',
    body: 'Track Net Clinical Hours, Weighted Avg Time/Patient, Third Next Available (TNA) days, 4-week wait trends against DHA targets, and Supply vs. Demand mismatches across Joint MTF or single-service views.',
    view: 'dashboard',
    icon: <LayoutDashboard className="w-5 h-5 text-sky-500" />,
  },
  {
    title: '2. Visual Schedule & Template Builder',
    subtitle: 'One-click brush editing + Role-Aware Med Tech pairing',
    body: 'Select any slot type (Acute, Routine, Wellness/PHA, Admin/Charting, Military Duty/PT, Frozen/Hold) and paint directly onto the Mon–Fri or Extended Sat grid. Real-time guardrails flag burnout admin floors and frozen-slot caps.',
    view: 'schedule',
    icon: <Calendar className="w-5 h-5 text-indigo-500" />,
  },
  {
    title: '3. "What-If" Capacity & Policy Simulator',
    subtitle: 'Test PCS surges, TDY waves & 20-min standardization safely',
    body: 'Adjust staffing FTEs, slot durations, TDY/leave deductions, no-show rates, and demand surges with instant side-by-side Before vs. After capacity, ATC compliance %, and backlog projections.',
    view: 'simulator',
    icon: <Sliders className="w-5 h-5 text-emerald-500" />,
  },
  {
    title: '4. GPM Audit Center & Commander Brief',
    subtitle: 'One-click remediations & print-ready stand-up briefs',
    body: 'Review prioritized findings (like excessive Frozen/Hold blocks on CPT Smith), apply one-click fixes to restore 24-hr Acute access, and export anonymized JSON/CSV or print the Commander Stand-Up Brief.',
    view: 'audit',
    icon: <ClipboardCheck className="w-5 h-5 text-amber-500" />,
  },
];

export const DemoTourModal: React.FC<DemoTourModalProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  if (!open) return null;

  const step = STEPS[stepIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <ShieldCheck className="w-4 h-4" />
            MHS Pulse — 30-Second Guided Tour
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Close tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              {step.icon}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {step.subtitle}
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {step.body}
          </p>

          <div className="flex items-center gap-1.5 pt-1">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setStepIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx
                    ? 'w-8 bg-sky-500'
                    : 'w-2.5 bg-slate-300 dark:bg-slate-700'
                }`}
                aria-label={`Step ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => {
              onNavigate(step.view);
              onClose();
            }}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            Jump to this view
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                onClick={() => setStepIdx((i) => i - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Back
              </button>
            )}
            {stepIdx < STEPS.length - 1 ? (
              <button
                onClick={() => setStepIdx((i) => i + 1)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                Start Exploring
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
