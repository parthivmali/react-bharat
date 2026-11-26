// Creates .d.mts / .d.cts twins of every .d.ts so ESM and CJS consumers each get
// declarations that match the module format of the file they import.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist", import.meta.url));

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name.endsWith(".d.ts")) {
      const src = readFileSync(path, "utf8");
      const rewrite = (ext) => src.replace(/(from\s+|import\()(["'])(\.{1,2}\/[^"']+)\.js\2/g, `$1$2$3.${ext}$2`);
      writeFileSync(path.replace(/\.d\.ts$/, ".d.mts"), rewrite("mjs"));
      writeFileSync(path.replace(/\.d\.ts$/, ".d.cts"), rewrite("cjs"));
    }
  }
}

walk(dist);
console.log("postbuild: wrote .d.mts/.d.cts declarations");
