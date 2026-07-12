# The Loop Writes the Skill

A blog post with an embedded interactive demo, deployed to GitHub Pages.

## Local dev

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview   # serve the production build locally
```

## Deploying to GitHub Pages

Deploys run automatically via `.github/workflows/deploy.yml` on every push
to `main`.

One-time manual step: in the repo, go to **Settings → Pages → Source** and
select **GitHub Actions**.

The site is served at `https://<owner>.github.io/loops-write-skills/`. If
the repo is ever renamed, update `REPO_NAME` in `vite.config.js` to match —
it's the single source of the Pages base path.

## Structure

```
src/
  main.jsx            entry point
  App.jsx              article shell (header, footer, typography)
  Post.jsx              blog content as JSX
  WormSweepDemo.jsx    interactive demo, mounted mid-article
  styles.css
content/blog.md        markdown source of the post (kept for future edits)
```
