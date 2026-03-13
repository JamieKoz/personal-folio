# Personal Portfolio

Interactive, story-driven portfolio site built with React + TypeScript + Vite.

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

This project is configured with:

- Vite `base` set to `/personal-folio/`
- `gh-pages` deployment script publishing the `dist` folder

Deploy steps:

1. Push your latest code to your default branch.
2. Run:

```bash
npm run deploy
```

3. In GitHub repo settings, ensure **Pages** is set to deploy from the `gh-pages` branch.

If your repo name changes, update `base` in `vite.config.ts` to match `/<repo-name>/`.
