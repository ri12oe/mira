// Lets Node's built-in test runner understand the app's "@/" imports.
//
// Node 24 runs TypeScript files directly (it strips the types), but it doesn't
// read tsconfig.json, so `import { formatTime } from "@/utils/format-time"`
// would fail. This hook applies the same rule as tsconfig's "paths":
// "@/utils/format-time" → src/utils/format-time.ts.
//
// Used by `npm test` (node --import ./tests/alias-loader.mjs --test ...).
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url);
const EXTENSIONS = [".ts", ".tsx", "/index.ts"];

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = new URL(specifier.slice(2), SRC).href;
      for (const ext of EXTENSIONS) {
        const url = new URL(base + ext);
        if (existsSync(url)) return nextResolve(url.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
