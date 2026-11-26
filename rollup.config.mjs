import { readFileSync } from "node:fs";
import typescript from "@rollup/plugin-typescript";

const entries = {
  index: "src/index.ts",
  "validators/index": "src/validators/index.ts",
  "format/index": "src/format/index.ts",
  "tax/index": "src/tax/index.ts",
  "upi/index": "src/upi/index.ts",
  "data/index": "src/data/index.ts",
  "inputs/index": "src/inputs/index.ts",
  "lookup/index": "src/lookup/index.ts",
  "zod/index": "src/zod/index.ts",
};

const DIRECTIVE_RE = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*["']use client["'];?/;

/**
 * Rollup drops module-level directives. With preserveModules every source file
 * becomes its own output file, so we re-add "use client" to exactly the files
 * whose source starts with it (components and hooks), and to no others.
 */
function preserveUseClient() {
  const clientModules = new Set();
  return {
    name: "preserve-use-client",
    transform(code, id) {
      if (DIRECTIVE_RE.test(code)) clientModules.add(id);
      return null;
    },
    renderChunk(code, chunk) {
      const id = chunk.facadeModuleId ?? chunk.moduleIds[0];
      if (!id || !clientModules.has(id)) return null;
      return { code: `"use client";\n${code}`, map: null };
    },
  };
}

const external = (id) => /^(react|react-dom|zod)(\/|$)/.test(id);

const shared = {
  dir: "dist",
  preserveModules: true,
  preserveModulesRoot: "src",
  sourcemap: false,
};

export default {
  input: entries,
  external,
  treeshake: { moduleSideEffects: false },
  plugins: [
    typescript({
      tsconfig: "./tsconfig.build.json",
      declaration: false,
      emitDeclarationOnly: false,
      noEmit: false,
      noEmitOnError: true,
      outDir: "dist",
      rootDir: "src",
    }),
    preserveUseClient(),
  ],
  onwarn(warning, warn) {
    // Expected: rollup reports the "use client" directives it strips; the plugin re-adds them.
    if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
    warn(warning);
  },
  output: [
    { ...shared, format: "es", entryFileNames: "[name].mjs" },
    { ...shared, format: "cjs", entryFileNames: "[name].cjs", exports: "named", interop: "auto" },
  ],
};

// Keep the version visible in build logs.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
console.log(`Building ${pkg.name}@${pkg.version}`);
