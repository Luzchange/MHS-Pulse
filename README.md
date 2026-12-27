# MHS Pulse — Joint DHA Provider Scheduling & Access-to-Care (ATC) Optimization Platform

**MHS Pulse** is a zero-PHI/PII clinical scheduling, capacity analytics, and Access-to-Care (ATC) optimization web application built for **Joint Military Treatment Facilities (MTFs)** across the **Air Force, Army, Navy/USMC, and Space Force**.

It enables **Group Practice Managers (GPMs), Flight Commanders, Clinic Chiefs, and clinical teams** to audit provider templates, detect 24-hour Acute and 7-day Routine ATC breaches, prevent physical exam room collisions, estimate TRICARE network leakage, and run "What-If" surge simulations in under 30 seconds.

---

## 1. Security Boundary & Zero-PHI Data Model

MHS Pulse contains **zero patient identifiers or clinical diagnoses** (no patient names, SSNs, DODIDs, MRNs, or ICD-10 codes). Every schedule entry is modeled strictly as an anonymized operational slot:

```ts
interface AnonymizedSlot {
  slot_id: string;           // e.g., "SLT-W4-0102"
  service_branch: 'Air Force' | 'Army' | 'Navy/USMC' | 'Space Force';
  provider_id: string;
  provider_role: 'MD/DO' | 'Flight Surgeon' | 'PA/NP' | 'IDC/Medic' | 'Med Tech';
  clinic: 'Family Health' | 'Flight Medicine' | 'Pediatrics' | 'Physical Therapy' | 'Dental/Optometry';
  appt_type: SlotType;       // Bookable Direct Care vs. Non-Bookable Military Duty
  modality?: 'In-Person' | 'Video / DHA Connected Health' | 'Telephone';
  duration_min: number;
  days_waited: number;
  status: 'booked' | 'open' | 'no_show' | 'completed' | 'blocked';
  week_index: number;        // 0..3 (4-week rolling window; 3 = current live week)
  day_of_week: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  time_block: string;        // e.g., "08:00"
  duty_detail?: string;      // Non-bookable military duty label (e.g., AF Form 469, Unit PT)
}
```

All state is persisted locally in browser `localStorage` (`mhs_pulse_state_v2`) with full JSON import/export and CSV schedule export.

---

## 2. Operational Feature Suites

### Suite 1: Drag-and-Drop Block Painting, Template Cloning & Discern CSV Importer
- **Block-Painting Brush Mode:** Pick any slot type and visit modality (`In-Person`, `Video / DHA Connected Health`, `Telephone`) and **click-and-drag** across grid cells to repaint templates rapidly.
- **Undo / Redo:** Full 30-step history stack (`Ctrl+Z` / `Ctrl+Y` or toolbar buttons) grouping each drag stroke or bulk clone into a single undoable step.
- **Template Cloning:** Copy a provider's weekly schedule onto another single provider or an entire clinic/flight team, with an optional **Preserve existing TDY/Leave blocks** toggle.
- **Anonymized MHS GENESIS / Discern CSV Importer:** Drag-and-drop CSV uploader with:
  - **Automatic PHI Guardrail Scanner:** Detects and strips/blocks columns whose headers or values match restricted PHI/PII patterns (`name`, `patient`, `ssn`, `dodid`, `edipi`, `mrn`, `dob`, `phone`, `email`, `diagnosis`, SSNs, 10-digit DODIDs) before any data touches `localStorage`.
  - **Interactive Column Mapping:** Map local MTF CSV headers (`appointment_type`, `request_date`, `appt_date`, `duration_min`, `provider_role`, `status`, `clinic_name`, `modality`) without touching code.
  - **Download Sample Anonymized CSV** button for instant testing.

### Suite 2: Telehealth Ratios, Exam Room Constraints & Commander Stand-Up PDF Brief
- **In-Person vs. Telehealth / Virtual Visit Toggle:** Every bookable slot tracks modality (`In-Person`, `Video / DHA Connected Health`, `Telephone`). Filter the Dashboard by modality and track exam room hours saved by virtual visits.
- **Physical Exam Room & Space Constraint Checker:** Configurable `Usable Exam Rooms` per clinic in Settings. Real-time collision detector flags any time block where simultaneous `In-Person` providers exceed available rooms, with one-click **Convert Overflow -> Video** remediation.
- **One-Click Commander Stand-Up Print/PDF Brief:** Dedicated `@media print`-optimized Executive Brief Mode displaying Overall ATC Compliance %, the **30-Minute Lobby Wait Time Tracker**, Virtual/Room relief, TRICARE leakage summary, and the **Top 3 Clinic Bottlenecks & Recommended Template Adjustments** for next week.

### Suite 3: Multi-Clinic Wing Rollup Heatmap & TRICARE Network Leakage Estimator
- **Top-Level Scope Selector:** Filter across `Entire MTF / Wing`, `Family Health`, `Flight Medicine`, `Pediatrics`, `Physical Therapy`, or `Dental/Optometry` alongside Service Branch filters.
- **Color-Coded ATC Heatmap Matrix:** Clinics × Metrics (`Acute 24h`, `Routine 7d/3d`, `Well/Spec 28d/7d`, `Utilization %`, `Frozen %`, `No-Show %`, `TNA Days`, `Room Collisions`, `Lobby Wait`). Click any row to drill into that clinic.
- **TRICARE Network Leakage Estimator:** Automatically estimates monthly deferred-to-network appointments and dollar impact when clinics breach 24h Acute or 28d Specialty/Wellness targets, with editable Primary Care & Specialty unit-cost assumptions and a **Slots Needed to Recapture Care** calculator.

---

## 3. DHA Regulatory Rules & Formulas

### ATC Wait-Time Thresholds
| Appointment Type | Standard DHA Target | Enhanced Goal Toggle |
|---|---|---|
| **Acute / Urgent** | `<= 1 day` (24 hours) | `<= 1 day` |
| **Routine Primary Care** | `<= 7 calendar days` | `<= 3 calendar days` |
| **Wellness / Preventive / PHA** | `<= 28 calendar days` | `<= 7 calendar days` |
| **Specialty / Referral / Flight Phys** | `<= 28 calendar days` | `<= 28 calendar days` |
| **Established / Follow-Up** | `<= 14 calendar days` | Configurable |

### Compliance Status Badges
- **`PASS` (Green):** `>= 90%` within ATC target
- **`WATCH` (Amber):** `75% – 89.9%` within ATC target
- **`BREACH` (Red):** `< 75%` within ATC target (or TNA exceeding 125% of target)

### Core Formulas
- **Net Clinical Hours / Week:** $\sum_{s \in \text{Bookable}} s.\text{duration\_min} / 60$
- **Weighted Average Time per Patient:** $\sum_{s \in \text{Bookable}} s.\text{duration\_min} / |\text{Bookable Slots}|$
- **Template Utilization (%):** $|\text{booked} \cup \text{completed} \cup \text{no\_show}| / |\text{Bookable Slots}| \times 100$
- **Third Next Available (TNA):** Estimated calendar days to the 3rd open slot per care category, scaled by live supply-to-demand backlog ratio.
- **Monthly TRICARE Network Leakage ($):** $(\text{Deferred PC/Mo} \times C_{\text{PC}}) + (\text{Deferred Spec/Mo} \times C_{\text{Spec}})$, where monthly volume is scaled from weekly breach deferrals ($\times 4.33$).
- **Data Hygiene Score (0–100%):**
  $$\text{Hygiene Score} = \text{round}\left(\frac{\text{Clean Rows} + 0.5 \times \text{Warning Rows}}{\text{Total Rows}} \times 100\right)$$
  Quarantines impossible dates (`appt_date < request_date`), duplicate `(provider_id + date + start_time)` collisions, and blank appointment types; flags stalled pending requests older than 14 days (Acute/Routine) or 45 days (Wellness/Specialty).
- **Provider Cognitive Load Index & Admin Buffer Ratio:**
  $$\text{Daily Cognitive Load} = \frac{\sum w(s.\text{appt\_type})}{\text{Active Days}}, \quad \text{Admin Buffer Ratio} = \frac{\text{Admin Minutes}}{\text{Total Duty Minutes}} \times 100$$
  Default weights: `Acute = 1.5`, `Specialty/Proc = 1.8`, `Routine = 1.0`, `Wellness/PHA = 1.0`, `Established/F/U = 0.9`, `Med Tech Task = 0.5`. Flags `Overload Risk` on streaks of 6+ consecutive high-intensity visits or Admin Buffer Ratio `< 10%`.
- **30-Minute In-Clinic Lobby Wait Cascade:**
  Models intraday delay accumulation from `07:30` to `16:00` as a function of per-visit overrun variance ($\Delta \in [0, 10]$ min/visit), weighted by In-Person Acute/Specialty vs. Routine density, with partial recovery across `Admin/Charting` buffers and the `12:00–13:00` lunch reset, compared against the 30-minute TRICARE Prime threshold (both Mean and 90th Percentile).
- **Mass-Event Readiness Surge Recovery Window (Days):**
  $$\text{Slots Displaced} = \text{round}\left(\text{Daily Bookable Slots} \times D_{\text{event}} \times \left(0.82 P_{\text{prov}} + 0.22 P_{\text{tech}}\right)\right)$$
  $$\text{Recovery Window (Business Days)} = \left\lceil \frac{\text{Slots Displaced}}{\text{Daily Net Recapture Capacity}} \right\rceil$$

---

## 4. Running Locally

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Type-check and build production web bundle
npm run build

# Package as standalone Windows Desktop .exe (Portable + NSIS Installer)
npm run dist:win
```

### Windows Desktop Executables
Running `npm run dist:win` outputs ready-to-run Windows x64 executables in the `release/` directory:
- `release/MHS-Pulse-Portable-1.0.0.exe` — Zero-install standalone executable (double-click to run immediately).
- `release/MHS-Pulse-Setup-1.0.0.exe` — Standard Windows installer with Desktop & Start Menu shortcuts.

Open the local URL printed by Vite (typically `http://localhost:5173`). Use **Commander Brief** in the top bar for a single-page print/PDF readiness snapshot, **Tour** for a guided walkthrough, or **Reset** to restore the baseline synthetic multi-clinic MTF dataset.
