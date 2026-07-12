# SPEC: "The Loop Writes the Skill" — blog + interactive demo on GitHub Pages

## Goal
A single-page static site: a long-form technical blog post with an interactive React demo embedded mid-article, deployed to GitHub Pages via GitHub Actions.

## Inputs provided in this bundle
- `content/blog.md` — the full blog post. Treat the prose as final copy (light edits for flow are fine; do not change claims, numbers, or structure). The marker `<!-- DEMO EMBEDS HERE -->` shows where the demo component mounts.
- `src-assets/WormSweepDemo.jsx` — the complete, working demo component (default export `WormSweepDemo`, no required props). Treat its simulation logic as final; you may adapt styling tokens to the page but do not change the mechanics (issues, rules, distillation flywheel, verifier behavior).

## Stack
- Vite + React 18, plain JSX (no TypeScript needed).
- No router, no MDX framework required. Simplest approach: convert `blog.md` to JSX sections at build time (e.g., `marked` or `react-markdown`) OR hand-convert the markdown into a `Post.jsx` with the demo imported at the marker. Hand-conversion is acceptable and probably cleaner; keep prose in one file so future edits are easy.
- No localStorage/sessionStorage anywhere.
- Google Fonts: Space Grotesk (headings/UI), IBM Plex Mono (code/terminal), and a readable serif or humanist sans for article body (suggest: Source Serif 4 or keep Space Grotesk light). Match the demo's palette so the page feels like one artifact: page bg `#ECEDE8`, ink `#24282B`, accent `#C64B33`, deep green `#2F4A43`.

## Page structure
1. Header: title, one-line dek (italic paragraph from the top of blog.md), byline "Anshu · July 2026", link back to the site root.
2. Article body: typeset for reading — max-width ~68ch, 17–18px body, generous line-height, code spans in Plex Mono. Section headings from the markdown.
3. The demo mounts at the marker, full content width (max ~720px), visually set off (subtle border or background shift) so it reads as an interactive figure. Add a small caption under it: "Interactive: run the sweep, fail, distill the post-mortem into the skill, run again."
4. Footer: minimal — copyright line + link to source repo.

## Repo layout
```
/
  index.html
  vite.config.js        # base: '/<repo-name>/' — read from env or set literally
  package.json
  src/
    main.jsx
    App.jsx             # article shell + typography
    Post.jsx            # the blog content as JSX
    WormSweepDemo.jsx   # copied from src-assets/, unmodified mechanics
    styles.css
  .github/workflows/deploy.yml
  content/blog.md       # keep the markdown source in-repo for future edits
  CLAUDE.md
  SPEC.md
```

## Deployment
- GitHub Actions workflow: on push to `main`, `npm ci && npm run build`, deploy `dist/` with `actions/upload-pages-artifact` + `actions/deploy-pages` (Pages source: GitHub Actions).
- `vite.config.js` must set `base` to `'/<repo-name>/'` for project pages. Put the repo name in ONE place and comment it clearly.
- Add a README with: local dev (`npm run dev`), build, and the one-time Pages setup step (Settings → Pages → Source: GitHub Actions).

## Acceptance criteria
1. `npm run build` succeeds with zero warnings that matter.
2. Local `npm run dev`: article renders, demo is interactive, full flywheel works: run → fail → "distill" button appears → SKILL.md gains rules with version bump → subsequent run uses learned rules → clean run reports "no new lessons".
3. Scoreboard accumulates across runs; mode column shows skill version (v0, v3, v5…).
4. Mobile (390px): no horizontal scroll; terminal panel scrolls internally; toggles stack readably.
5. `prefers-reduced-motion` respected (the demo already includes this; don't break it).
6. No console errors during a full demo arc.
7. Deployed URL serves correctly with the project base path (assets not 404ing).

## Nice-to-have (only if quick)
- Anchor links on section headings.
- OG meta tags (title, description from the dek).
- A "reset demo" control that clears learned rules for re-presenting.

## Explicitly out of scope
- Analytics, comments, dark mode, routing, CMS, tests beyond a build check.
