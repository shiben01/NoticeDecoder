import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [react()],
  build: {
    modulePreload: { polyfill: false },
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
