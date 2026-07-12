# CLAUDE.md — project conventions

## What this project is
A blog post + embedded interactive demo ("The Loop Writes the Skill") for GitHub Pages. Full requirements live in SPEC.md — read it before doing anything.

## Hard rules
- `src/WormSweepDemo.jsx` simulation mechanics are FINAL: the 5 issues, the 5 learnable rules, the distillation flywheel, verifier behavior, probabilities, and copy inside the terminal log. Styling may be lightly adapted to page tokens; logic may not.
- `content/blog.md` prose is final copy. Convert faithfully to JSX; fix only obvious typos.
- No localStorage/sessionStorage. Demo state is in-memory only (resets on reload — that's intended for presenting).
- No new dependencies beyond: react, react-dom, vite, @vitejs/plugin-react, and (optionally) marked or react-markdown. Ask before adding anything else.
- Keep everything in plain JSX. No TypeScript migration.

## Style
- Palette and fonts are defined in SPEC.md §Stack — the article and demo must read as one designed artifact, not a template with a widget dropped in.
- Article typography: max-width ~68ch, comfortable line-height, minimal chrome. This is a reading page first.
- Prefer editing existing files over creating new ones. Small, reviewable commits with imperative messages ("Add deploy workflow", not "Added some stuff").

## Workflow
- After scaffolding, run `npm run build` and fix everything before claiming done.
- Verify the full demo arc manually in dev: naive run → distill → improved run → clean run → "no new lessons".
- The acceptance criteria in SPEC.md §Acceptance are the stop condition. All seven, verified, before you report completion.

## Deployment notes
- Project pages: `base` in vite.config.js must equal `'/<repo-name>/'`. This is the #1 cause of blank deployed pages — double-check it.
- Pages source must be set to "GitHub Actions" in repo settings (manual one-time step — remind the user in README).
