import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const src = (p: string) => fileURLToPath(new URL(`../src/${p}`, import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  // GitHub Pages serves the site from /<repo-name>/; the workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^react-bharat\/(validators|format|tax|upi|data|inputs|lookup|zod)$/, replacement: src("$1/index.ts") },
      { find: /^react-bharat$/, replacement: src("index.ts") },
    ],
  },
  build: { outDir: "dist", emptyOutDir: true },
});
