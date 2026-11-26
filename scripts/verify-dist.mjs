// Verifies the build output:
//  1. "use client" is the first statement of every component/hook file, and of no other file.
//  2. Pure subpaths (validators, format, tax, upi, data, zod, lookup core) never import React.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const CLIENT = /^(inputs\/(FormattedInput|idInputs|MobileInput|PINCodeInput|OTPInput|StateSelect)|lookup\/hooks)\.(mjs|cjs)$/;
const PURE = /^(validators|format|tax|upi|data|zod)\/|^lookup\/(core|pin|ifsc|keys)\.|^index\.|^(inputs|lookup)\/index\./;
const REACT_IMPORT = /(from\s*["']react(-dom)?(\/[^"']*)?["']|require\(["']react(-dom)?(\/[^"']*)?["']\))/;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(mjs|cjs)$/.test(name)) files.push(relative(dist, p).split(sep).join("/"));
  }
})(dist);

const errors = [];
const clientFiles = [];
for (const f of files) {
  const src = readFileSync(join(dist, f), "utf8");
  const hasDirective = src.startsWith('"use client";');
  if (hasDirective) clientFiles.push(f);
  if (CLIENT.test(f) && !hasDirective) errors.push(`missing "use client": ${f}`);
  if (!CLIENT.test(f) && src.includes("use client")) errors.push(`unexpected "use client": ${f}`);
  const isEntryReexport = /(^|\/)index\.(mjs|cjs)$/.test(f);
  if (PURE.test(f) && !isEntryReexport && REACT_IMPORT.test(src)) errors.push(`pure module imports React: ${f}`);
}

// Pure subpath entry points must not reach React through their re-exports either.
for (const entry of ["validators", "format", "tax", "upi", "data", "zod"]) {
  for (const ext of ["mjs", "cjs"]) {
    const seen = new Set();
    const stack = [`${entry}/index.${ext}`];
    while (stack.length) {
      const f = stack.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      const src = readFileSync(join(dist, f), "utf8");
      if (REACT_IMPORT.test(src)) errors.push(`react-bharat/${entry} (${ext}) reaches React via ${f}`);
      for (const m of src.matchAll(/(?:from\s*|require\()["'](\.{1,2}\/[^"']+)["']/g)) {
        stack.push(join(f, "..", m[1]).split(sep).join("/"));
      }
    }
  }
}

console.log(`"use client" files (${clientFiles.length}):\n  ${clientFiles.sort().join("\n  ")}`);
if (errors.length) {
  console.error(`\n${errors.join("\n")}`);
  process.exit(1);
}
console.log("\nverify-dist: OK (directives correct, pure subpaths are React-free)");
