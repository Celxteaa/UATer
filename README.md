# UATer — Offline-First User Acceptance Testing Tracker

A installable Progressive Web App (PWA) for running User Acceptance Testing (UAT):
create test cases, execute them, track Pass/Fail/Blocked status, see sign-off
readiness on a dashboard, and export/import everything as a neatly formatted,
color-coded Excel workbook.

## Features

- **Offline-first**: all data lives in the browser's IndexedDB. Create, edit,
  delete, filter and export test cases with no internet connection, once the
  app has been opened online at least one time.
- **Installable PWA**: manifest + service worker let you "Install" it to your
  desktop or phone home screen like a native app.
- **Multi-project**: keep separate UAT projects (e.g. per release/sprint),
  each with its own test cases.
- **Structured Excel export**: a `.xlsx` with a **Summary** sheet (sign-off
  stats, pass rate) and a **Test Cases** sheet — frozen header row, autofilter,
  dropdown validation for Status/Priority, and color-coded status cells
  (green = Pass, red = Fail, amber = Blocked, gray = Not Run, purple = N/A).
- **Excel import**: re-import an exported/edited workbook, or fill in the
  blank template offline and bring it back in. Matched by column header, so
  reordering columns is safe. Existing rows are matched by Test Case ID and
  updated; new rows are added.
- **Dashboard**: KPI cards, sign-off gauge, breakdown by module.

## Run it locally

Because Service Workers require `http(s)://` (not `file://`), serve the
folder with any static file server, for example:

```bash
# Python
python3 -m http.server 8080
# then open http://localhost:8080

# or Node
npx serve .
```

Then open the printed URL in your browser. Click **Install app** in the
sidebar (or your browser's install icon in the address bar) to add it as a
standalone app.

## Deploy it

Any static host works — no backend required:

- **GitHub Pages**: push this folder to a repo, enable Pages on the branch.
- **Netlify / Vercel / Cloudflare Pages**: drag-and-drop deploy this folder.

Once deployed over HTTPS, the service worker will precache the app shell on
first visit, so it keeps working offline afterwards (including on mobile,
installed to the home screen).

## Notes on the Excel engine

Excel export/import uses **ExcelJS**, loaded from a CDN (`exceljs.min.js`),
because it supports real cell styling (colors, fonts, column widths, frozen
panes) — the community edition of SheetJS does not support writing styles.
The service worker caches this script the first time it loads successfully,
so export/import keep working offline afterwards. If you need a fully
air-gapped deployment with zero CDN dependency, download
`exceljs.min.js` yourself and reference it locally in `index.html` instead of
the CDN URL, then add that path to `SHELL_ASSETS` in `sw.js`.

## Project structure

```
uat-pwa/
├── index.html         # App entry point
├── manifest.json       # PWA manifest
├── sw.js               # Service worker (offline caching)
├── css/styles.css      # Design system + all styles
├── js/db.js             # IndexedDB data layer
├── js/excel.js          # Excel export/import (ExcelJS)
├── js/app.js             # App logic & rendering
└── icons/               # App icons (192px, 512px)
```

## Data model (per test case)

`Test Case ID, Module/Feature, Title, Precondition, Test Steps, Expected
Result, Actual Result, Status (Pass/Fail/Blocked/Not Run/N/A), Priority
(High/Medium/Low), Test Type, Environment, Tester, Execution Date, Remarks`

All data stays on-device — nothing is sent to a server.
