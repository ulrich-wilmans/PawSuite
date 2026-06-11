# 🐾 PawSuite

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Deploy](https://img.shields.io/badge/deploy-GitHub%20Pages-success)

PawSuite is a self-contained, client-side Single Page Application (SPA) designed to automate and manage the complete operational workflow of a professional pet services business. It targets both solo operators and small teams, consolidating CRM, scheduling, invoicing, and analytics into a single polished interface — reducing end-of-month admin from hours to minutes, with no server required.

> **Screenshot:** _run the app locally and add a screenshot of the dashboard here_

## Features

- **Overview Dashboard** — KPI cards (revenue, outstanding, overdue, jobs), 6-month revenue chart, service breakdown, overdue alert banner, quick actions
- **Client CRM** — searchable client cards, full profile pages with jobs/invoices/notes tabs, multi-pet support, tags
- **Services & Rate Card** — CRUD services with rates and units, archiving with history preserved, default scaffold on first launch
- **Job Scheduler** — Week / Month / List / Today views, one-tap mark-complete (with confetti 🎉), job-to-invoice in one tap
- **Recurring Templates** — reusable job patterns, batch apply, bulk invoicing per date range
- **Invoice Builder** — line items from services or completed jobs, VAT handling, auto-save drafts, status workflow (draft → sent → paid / overdue)
- **Invoice Delivery** — pixel-accurate preview, PDF export (html2canvas + jsPDF), email and WhatsApp send, Xero-compatible CSV export
- **Google Maps Timeline Importer** — parse Takeout JSON, fuzzy-match visits to client addresses, duration filter, duplicate detection, generate jobs or invoice lines
- **Analytics** — 12-month revenue, revenue by service, job volume, top clients, invoice ageing, busy-days heatmap, summary KPIs
- **Settings** — company profile, logo, bank details, invoice branding, preferences (theme, currency, date format), full JSON backup/restore
- **Quality of Life** — command palette (Cmd/Ctrl+K), keyboard shortcuts, dark mode, undo delete, skeleton loaders, empty-state illustrations, PWA offline support

## Tech Stack

| Layer       | Technology                  |
| ----------- | --------------------------- |
| Framework   | React 18 + Vite             |
| Styling     | TailwindCSS v3              |
| Typography  | IBM Plex Sans / IBM Plex Mono |
| Icons       | Lucide React                |
| State       | Zustand                     |
| Persistence | IndexedDB via idb-keyval    |
| PDF         | html2canvas + jsPDF         |
| Dates       | date-fns                    |
| Charts      | Recharts                    |
| Animation   | Framer Motion               |
| Routing     | React Router v6 (hash-based) |
| Deploy      | Vite + GitHub Pages         |

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Install

```bash
git clone https://github.com/ulrich-wilmans/pawsuite.git
cd pawsuite
npm install
```

### Development server

```bash
npm run dev
```

### Build

```bash
npm run build
```

Output goes to `/dist`, configured for the `/pawsuite/` subpath.

### Deploy

Pushes to `main` deploy automatically via the GitHub Actions workflow, or deploy manually:

```bash
npm run deploy
```

## Data & Privacy

All data is stored **locally in your browser** (IndexedDB). Nothing is ever sent to any server. Use *Settings → Data Management* to export a JSON backup or restore one. The app works fully offline after the first load.

## License

[MIT](LICENSE)
