# Frontend

React and Vite single-page app. It has no backend: it reads the JSON files in `/data`, which `scripts/copy-data.mjs` copies into `public/data` before `dev` and `build`.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

- `src/components`: the dashboard (player picker, chart, shrinkage toggle, insight cards)
- `src/cinematic`: the scroll sections around it
- `public/cinematic/manifest.json`: optional video or frame sequences for each scroll section. All are set to `none`, so the sections draw their own visuals.
