import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],

  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",

    // 🔥 ISOLATION (already good)
    pool: "forks",
    poolOptions: {
      forks: {
        minForks: 1,
        maxForks: 4,
        isolate: true,
      },
    },

    // ⚡ PERFORMANCE CONTROL
    maxConcurrency: 5,
    testTimeout: 10000,
    hookTimeout: 10000,

    // 🧠 SMART TEST STRUCTURE
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", "dist"],

    // 🔥 COVERAGE (UPGRADED)
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],

      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },

      exclude: [
        "node_modules/",
        "src/test/",
        "*.config.js",
        "*.config.ts",
      ],
    },

    // 🔍 DEBUGGING SUPPORT
    logHeapUsage: true,
  },

  resolve: {
    // Vite matches alias keys in order, and a string key only matches when the
    // importee equals it or starts with `key + "/"`. The old catch-all was
    // `"@/": path.resolve(__dirname, "./src/")`, which can never match:
    // "@/contexts/use-cart" does not start with "@//". So every import from a
    // directory without its own entry - contexts, data, test, fallbacks,
    // server - failed to resolve under vitest while the app itself built fine,
    // because vite.config.ts already uses the correct form below. The
    // directory entries stay first so "@/api" keeps pointing at src/server/api
    // rather than src/api; the catch-all goes last and mirrors vite.config.ts.
    alias: {
      "@/components": path.resolve(__dirname, "./src/components"),
      "@/lib": path.resolve(__dirname, "./src/lib"),
      "@/api": path.resolve(__dirname, "./src/server/api"),
      "@/db": path.resolve(__dirname, "./src/server/db"),
      "@/layouts": path.resolve(__dirname, "./src/layouts"),
      "@/patterns": path.resolve(__dirname, "./src/patterns"),
      "@/pages": path.resolve(__dirname, "./src/pages"),
      "@/hooks": path.resolve(__dirname, "./src/hooks"),
      "@/styles": path.resolve(__dirname, "./src/styles"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});