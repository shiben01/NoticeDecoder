import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";
import { fileURLToPath, URL } from "node:url";

/**
 * Strips the `prop-types` runtime in production Vite builds while preserving real runtime
 * checks during Vitest and ESLint.
 *
 * @returns {import("vite").Plugin}
 */
function propTypesNoopPlugin() {
  const virtualId = "\0prop-types-prod";
  return {
    name: "prop-types-noop",
    apply: "build",
    enforce: "pre",
    resolveId(source) {
      return source === "prop-types" ? virtualId : null;
    },
    load(id) {
      if (id !== virtualId) return null;
      return [
        "const t = () => null;",
        "t.isRequired = t;",
        "const m = () => t;",
        "const p = { string: t, bool: t, func: t, object: t, number: t, array: t, node: t, any: t, element: t, shape: m, arrayOf: m, oneOf: m, oneOfType: m, instanceOf: m, exact: m, objectOf: m, checkPropTypes: t, resetWarningCache: t };",
        "export default p;",
      ].join("\n");
    },
  };
}

/**
 * Groups React core runtime packages into a separate cacheable vendor chunk.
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

const DEV_SERVER_CONFIG = {
  port: 5173,
  proxy: {
    "/api": {
      target: "http://localhost:5000",
      changeOrigin: true,
      timeout: 120000,
      proxyTimeout: 120000,
    },
  },
};

const TEST_CONFIG = {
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
};

function createBuildPlugins() {
  const plugins = [react(), propTypesNoopPlugin()];
  if (process.env.ANALYZE === "1") {
    plugins.push(
      visualizer({
        filename: "../.lighthouseci/bundle-stats.json",
        template: "raw-data",
        gzipSize: true,
      })
    );
  }
  return plugins;
}

export default defineConfig(({ command }) => {
  if (command === "build") {
    // Ensure Vite/React always compiles production runtime even if CI sets NODE_ENV=test.
    process.env.NODE_ENV = "production";
  }

  return {
    plugins: createBuildPlugins(),
    build: {
      target: "es2020",
      cssCodeSplit: true,
      sourcemap: false,
      modulePreload: { polyfill: false },
      rollupOptions: { output: { manualChunks: resolveManualChunks } },
    },
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: DEV_SERVER_CONFIG,
    test: TEST_CONFIG,
  };
});
