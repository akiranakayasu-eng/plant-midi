import { defineConfig } from "vitest/config";
// nodebase is TypeScript source inside node_modules: let vite transform it instead of leaving it to node.
export default defineConfig({ test: { include: ["packages/*/tests/**/*.test.ts", "apps/*-app/*.test.ts"], server: { deps: { inline: [/nodebase/] } } } });
