import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Repo name for GitHub Pages project base path — change this if the repo is renamed.
const REPO_NAME = "loops-write-skills";

export default defineConfig({
  plugins: [react()],
  base: `/${REPO_NAME}/`,
});
