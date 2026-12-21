# Sketchpad Development

A standalone, open-source companion for Sketchpad's ongoing graphical research and content development. It is intentionally a small hobbyist tool, not a team project-management service.

## Run locally

Install Node.js 20 or later, clone/download the project and run:

    npm start

Open http://localhost:5180 in a browser. No dependencies, API key, database account or build step. The static files can also be served by any ordinary static HTTP server. Do not open index.html with file:// (ES modules need HTTP).

## What is included

- Gallery script records, conversions, figures, research and experiments.
- To-do items, errors and enhancements; status, priority and acceptance notes separate verification from user acceptance.
- A notebook tree with notebooks, section groups, sections, pages and subpages; text/Markdown editing and preview, favorites, move and delete.
- Bidirectional relationships between any two records or notebook items.
- Search, image/file attachments, a dashboard and JSON backup/restore.
- No accounts or network calls; original scripts are not executed.

All data is stored locally in the browser (per browser profile and site origin). Export JSON backups frequently. Restore replaces the current dataset after confirmation. Browser storage has a quota and may be cleared; attachment files are limited to 2 MB each and aggregate capacity depends on the browser. A failed save is reported, and in-memory data can still be exported. Keep large original files in your existing Sketchpad directory and record their paths instead.

## Tests

    npm test

Optional browser smoke test: install Playwright and Chromium in your development environment, start the local server, then run `node tests/browser-smoke.mjs`. Set PW_CHROMIUM to an existing Chromium executable if desired.

## Scope

This first standalone version does not import the live Sketchpad gallery automatically or integrate with its Home tab. Notebook pages use a lightweight Markdown editor instead of a free-positioned rich-text canvas. No source code or working records are uploaded by the application. The sample welcome page is not a real development record.

See [architecture](docs/architecture.md), [requirements](docs/requirements.md), [roadmap](roadmap.md) and [evaluation checklist](checklist.md).
