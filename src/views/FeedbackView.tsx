import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowUp,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  Filter,
  Lightbulb,
  MessageSquarePlus,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useMhs } from '../context/MhsContext';
import {
  FeedbackCategory,
  FeedbackPriority,
  FeedbackStatus,
  FeedbackUserRole,
} from '../types/mhs';

const CATEGORIES: FeedbackCategory[] = [
  'Wish-List Feature',
  'Bug / Glitch',
  'DHA Policy / Rule Update',
  'UI / Usability',
  'CSV Import Issue',
];

const USER_ROLES: FeedbackUserRole[] = [
  'GPM / 4A0',
  'MD/DO / Flight Surgeon',
  'PA/NP',
  'Med Tech / 4N0 / 68W / HM',
  'Commander / Leadership',
];

const PRIORITIES: FeedbackPriority[] = [
  'Low',
  'Medium',
  'High — Blocks Workflow',
];

const STATUSES: FeedbackStatus[] = [
  'New',
  'Under Review',
  'Planned',
  'In Pilot',
  'Completed',
];

const STATUS_BADGE_STYLES: Record<FeedbackStatus, string> = {
  New: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  'Under Review': 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Planned: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  'In Pilot': 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  Completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
};

const PRIORITY_STYLES: Record<FeedbackPriority, string> = {
  Low: 'text-slate-500 dark:text-slate-400',
  Medium: 'text-amber-600 dark:text-amber-400',
  'High — Blocks Workflow': 'text-rose-600 dark:text-rose-400 font-bold',
};

const PHI_CHECK_REGEX = /(\b\d{3}-\d{2}-\d{4}\b|\b\d{10}\b)/;

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const FeedbackView: React.FC = () => {
  const {
    state,
    addFeedbackItem,
    toggleFeedbackUpvote,
    updateFeedbackStatus,
    exportFeedbackJson,
    exportFeedbackCsv,
  } = useMhs();

  const defaultScopeLabel = `${state.selectedBranch} · ${state.selectedClinic}`;

  // Form state
  const [category, setCategory] = useState<FeedbackCategory>('Wish-List Feature');
  const [serviceBranchMtf, setServiceBranchMtf] = useState<string>(defaultScopeLabel);
  const [userRole, setUserRole] = useState<FeedbackUserRole>('GPM / 4A0');
  const [priority, setPriority] = useState<FeedbackPriority>('Medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [phiWarning, setPhiWarning] = useState<string | null>(null);
  const [submittedToast, setSubmittedToast] = useState(false);

  // Sync Service Branch / MTF auto-fill whenever top-bar scope changes
  useEffect(() => {
    setServiceBranchMtf(`${state.selectedBranch} · ${state.selectedClinic}`);
  }, [state.selectedBranch, state.selectedClinic]);

  // Board filter & sort state
  const [filterCategory, setFilterCategory] = useState<'All' | FeedbackCategory>('All');
  const [filterStatus, setFilterStatus] = useState<'All' | FeedbackStatus>('All');
  const [sortBy, setSortBy] = useState<'votes' | 'newest'>('votes');

  const filteredItems = useMemo(() => {
    return state.feedbackItems
      .filter((item) => {
        if (filterCategory !== 'All' && item.category !== filterCategory) return false;
        if (filterStatus !== 'All' && item.status !== filterStatus) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'votes') {
          if (b.votes !== a.votes) return b.votes - a.votes;
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
        }
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
  }, [state.feedbackItems, filterCategory, filterStatus, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    if (PHI_CHECK_REGEX.test(title) || PHI_CHECK_REGEX.test(description)) {
      setPhiWarning(
        'Potential SSN or 10-digit DODID pattern detected! Remove all patient/personnel identifiers before submitting.'
      );
      return;
    }

    setPhiWarning(null);
    addFeedbackItem({
      title,
      description,
      category,
      serviceBranchMtf,
      userRole,
      priority,
    });
    setTitle('');
    setDescription('');
    setSubmittedToast(true);
    setTimeout(() => setSubmittedToast(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-sky-500" />
            Feedback &amp; Community Wish List
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Submit bug reports, template workflow ideas, and DHA rule updates — upvote the add-ons your clinic needs most.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              downloadFile(
                exportFeedbackJson(),
                'mhs-pulse-feedback-wishlist.json',
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-500" /> Export JSON
          </button>
          <button
            onClick={() =>
              downloadFile(
                exportFeedbackCsv(),
                'mhs-pulse-feedback-wishlist.csv',
                'text/csv;charset=utf-8;'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Export CSV
          </button>
        </div>
      </div>

      {/* Main Split: Submission Form (Left) + Voting Board (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submit Idea / Feedback Form */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Submit Idea / Feedback
            </h2>
          </div>

          {/* Strict Zero-PHI Reminder Banner */}
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong>Zero-PHI Reminder:</strong> Do not include patient names, SSNs, DODIDs, or diagnoses. Keep all feedback strictly operational.
            </div>
          </div>

          {phiWarning && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{phiWarning}</span>
            </div>
          )}

          {submittedToast && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Submitted to the Community Wish List and saved locally!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  User Role
                </label>
                <select
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value as FeedbackUserRole)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Branch / MTF
                </label>
                <input
                  type="text"
                  value={serviceBranchMtf}
                  onChange={(e) => setServiceBranchMtf(e.target.value)}
                  placeholder="e.g., Air Force · Family Health"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Priority / Impact
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as FeedbackPriority)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short summary of the bug or wish-list add-on..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, the clinic workflow bottleneck, or the requested feature..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Send className="w-3.5 h-3.5" /> Submit to Wish List
            </button>
          </form>
        </div>

        {/* Community Wish List & Voting Board */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filters & Sort Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" /> Filter:
              </span>
              <select
                aria-label="Filter by Category"
                value={filterCategory}
                onChange={(e) =>
                  setFilterCategory(e.target.value as 'All' | FeedbackCategory)
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Status"
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as 'All' | FeedbackStatus)
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]">
              <button
                onClick={() => setSortBy('votes')}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  sortBy === 'votes'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Most Votes
              </button>
              <button
                onClick={() => setSortBy('newest')}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  sortBy === 'newest'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Newest
              </button>
            </div>
          </div>

          {/* Wish List Cards */}
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-8 text-center text-xs text-slate-500">
              No feedback items match the selected filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 shadow-sm flex items-start gap-4"
                >
                  {/* Upvote (+1) Button */}
                  <button
                    onClick={() => toggleFeedbackUpvote(item.id)}
                    title={item.hasUpvoted ? 'Remove upvote' : 'Upvote (+1)'}
                    className={`shrink-0 w-14 py-2 rounded-xl border flex flex-col items-center justify-center transition-all ${
                      item.hasUpvoted
                        ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-400 hover:text-sky-600 dark:hover:text-sky-400'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span className="text-sm font-extrabold font-mono leading-tight mt-0.5">
                      {item.votes}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider opacity-80">
                      {item.hasUpvoted ? 'Voted' : '+1'}
                    </span>
                  </button>

                  {/* Card Body */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                          {item.category}
                        </span>
                        <span className={`text-[11px] ${PRIORITY_STYLES[item.priority]}`}>
                          · {item.priority}
                        </span>
                      </div>

                      {/* Admin Status Toggle */}
                      <select
                        aria-label={`Change status for ${item.title}`}
                        value={item.status}
                        onChange={(e) =>
                          updateFeedbackStatus(item.id, e.target.value as FeedbackStatus)
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide border cursor-pointer focus:outline-none ${
                          STATUS_BADGE_STYLES[item.status]
                        }`}
                      >
                        {STATUSES.map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-sky-600 dark:text-sky-400">
                        {item.serviceBranchMtf}
                      </span>
                      <span>·</span>
                      <span>{item.userRole}</span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
