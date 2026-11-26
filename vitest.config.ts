import { defineConfig } from "vitest/config";

const pure90 = { lines: 90, functions: 90, branches: 90, statements: 90 };

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    include: ["test/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "html", "json-summary"],
      thresholds: {
        // Pure (React-free) modules: at least 90% on every metric.
        "src/validators/**": pure90,
        "src/format/**": pure90,
        "src/tax/**": pure90,
        "src/upi/**": pure90,
        "src/data/**": pure90,
        "src/zod/**": pure90,
        "src/lookup/{core,pin,ifsc,keys}.ts": pure90,
        // Components and hooks.
        "src/inputs/**": { lines: 85, functions: 85, branches: 80, statements: 85 },
      },
    },
  },
});
