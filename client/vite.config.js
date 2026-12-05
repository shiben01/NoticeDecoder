import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { fileURLToPath, URL } from "node:url";

const ANALYZE_PLUGINS =
  process.env.ANALYZE === "1"
    ? [
        visualizer({
          filename: "../.lighthouseci/bundle-stats.json",
          template: "raw-data",
          gzipSize: true,
        }),
      ]
    : [];

/**
 * Groups React runtime packages into a separate cacheable vendor chunk.
 *
 * @param {string} id
 */
function resolveManualChunks(id) {
  const normalized = id.replace(/\\/g, "/");
  if (
    normalized.includes("/node_modules/react/") ||
    normalized.includes("/node_modules/react-dom/") ||
    normalized.includes("/node_modules/scheduler/")
  ) {
    return "react-vendor";
  }
  return undefined;
}

export default defineConfig({
  plugins: [react(), ...ANALYZE_PLUGINS],
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        manualChunks: resolveManualChunks,
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        timeout: 120000,
        proxyTimeout: 120000,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: fileURLToPath(new URL("./src/test/setup.js", import.meta.url)),
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "json-summary"],
      include: ["src/**/*.{js,jsx}"],
      exclude: ["src/main.jsx", "src/test/**", "**/*.test.{js,jsx}"],
      thresholds: {
        lines: 92,
        statements: 92,
        functions: 92,
        branches: 85,
      },
    },
  },
});
