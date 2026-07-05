# SignalForge Guardian UI

This Next.js app now has two primary surfaces:

- `/` — cinematic 3D product landing
- `/console` — Guardian product console and scan dashboard

## Local development

From the repo root:

```bash
npm install
npm run ui:dev
```

Open [http://localhost:3001](http://localhost:3001).

## Production build

From the repo root:

```bash
npm run ui:build
```

## Deploy options

### Vercel

Set the project root to `ui/` and deploy as a standard Next.js app.

### Cloudflare Pages

- Framework preset: `Next.js`
- Root directory: `ui`
- Build command: `npm install && npm run build`
- Output directory: leave default for Next.js on Pages

### What ships

- Landing page with raw `three`-powered 3D runtime narrative
- `/console` scan experience
- Brand assets under `ui/public/brand/`
