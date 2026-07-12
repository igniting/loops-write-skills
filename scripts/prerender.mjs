// Postbuild step: renders <App/> to static HTML and injects it into
// dist/index.html, so the article text is present in the served markup for
// crawlers/bots/link-previews instead of only appearing after JS hydrates.
//
// Uses Vite's own SSR build (via `vite`, already a devDependency — no new
// package) so the SSR bundle resolves image imports to the exact same
// content-hashed URLs the client build already produced, then discards the
// SSR bundle. React hydrates the prerendered markup client-side as normal.
import { build } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const REPO_NAME = "loops-write-skills"; // must match vite.config.js
const ssrOutDir = "dist-ssr";

await build({
  root,
  base: `/${REPO_NAME}/`,
  plugins: [react()],
  logLevel: "warn",
  build: {
    ssr: "src/entry-server.jsx",
    outDir: ssrOutDir,
    emptyOutDir: true,
  },
});

const ssrDir = path.join(root, ssrOutDir);
const entryFile = fs.readdirSync(ssrDir).find((f) => /^entry-server\.(js|mjs|cjs)$/.test(f));
if (!entryFile) {
  throw new Error(`prerender: couldn't find entry-server bundle in ${ssrOutDir}`);
}

const { render } = await import(path.join(ssrDir, entryFile));
const appHtml = render();

const indexPath = path.join(root, "dist", "index.html");
let html = fs.readFileSync(indexPath, "utf-8");
if (!html.includes('<div id="root"></div>')) {
  throw new Error("prerender: dist/index.html doesn't contain the expected empty root div");
}
html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
fs.writeFileSync(indexPath, html);

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${appHtml.length} chars into dist/index.html`);
