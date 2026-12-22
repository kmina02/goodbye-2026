# Goodbye, 2026

**Live site:** https://kmina02.github.io/goodbye-2026/

**Repository:** https://github.com/kmina02/goodbye-2026

A reflection website: draw a question from the memory dispenser, write and keep an answer, and collect 30 memories in a glowing **2026** tray. Download a PDF with the cover, all questions and every full saved answer.

## Run and verify

Node.js 24 is used in CI. No npm dependencies or installation are needed.

```sh
npm test
npm run build
npm run check
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. `docs/memory-room.html` is the editable source; `dist/index.html` is the deployment entry point.

## Deploy

The `main` branch runs `.github/workflows/pages.yml`: test, build, verify, then publish the allowlisted `dist/` artifact to GitHub Pages. Configure the repository's Pages source as **GitHub Actions**. The build uses relative asset URLs so project Pages paths work.

## Data and privacy

Answers and unfinished drafts remain in each visitor's browser localStorage. There is no backend, account sync, analytics, or answer upload. Returning to the same origin in the same browser restores the collection. Clearing site data, private browsing, a different browser/device, or a different origin can remove or hide that local record. Saving can fail; the UI surfaces an error instead of silently reporting success.

The full PDF is generated on the visitor's device after all 30 answers have been kept. It contains private answers, so users should review where they share the downloaded file. The public sample PDF uses fictional content only. PDF pages are rasterized and do not provide a searchable text layer.

Development notes, screenshots, temporary files, and earlier sharing experiments are excluded from the deployed site. The initial local `file:` prototype and the hosted HTTPS site have separate storage; local prototype answers do not automatically move to the public site.
