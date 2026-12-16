import { defineConfig } from "vitest/config";

// Unit tests for pure helpers, plus components rendered to static HTML (react-dom/server).
// Kept separate from vite.config.ts so the production build config is untouched. Node environment: no DOM needed.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
