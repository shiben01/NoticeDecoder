import js from "@eslint/js";
import globals from "globals";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import jsxA11yPlugin from "eslint-plugin-jsx-a11y";

const QUALITY_RULES = {
  "max-lines": ["error", { max: 250, skipBlankLines: false, skipComments: false }],
  "max-lines-per-function": ["error", { max: 50, skipBlankLines: false, skipComments: false }],
  complexity: ["error", 12],
  "max-depth": ["error", 4],
  "no-console": "error",
  "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  eqeqeq: "error",
  "prefer-const": "error",
};

export default [
  js.configs.recommended,
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.gemini/**",
      "**/coverage/**",
      "scratch/**",
      "playwright-report/**",
      "test-results/**",
      "client/dist/**",
      "server/dist/**",
    ],
  },
  // Client React application (with React, Hooks, jsx-a11y, PropTypes, and strict size/complexity limits)
  {
    files: ["client/src/**/*.{js,jsx}"],
    plugins: {
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
      "jsx-a11y": jsxA11yPlugin,
    },
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.es2021,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      ...jsxA11yPlugin.configs.recommended.rules,
      ...QUALITY_RULES,
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "error",
    },
  },
  // Client test files (Vitest + JSDOM globals; describe blocks allowed longer than 50 lines)
  {
    files: ["client/src/test/**/*.{js,jsx}", "client/src/**/*.test.{js,jsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
        global: "readonly",
      },
    },
    rules: {
      "react/prop-types": "off",
    },
  },
  // Server, shared, e2e, scripts, and config Node modules
  {
    files: [
      "server/**/*.js",
      "shared/**/*.js",
      "e2e/**/*.js",
      "scripts/**/*.mjs",
      "*.config.js",
      "client/*.config.js",
    ],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.browser,
        ...globals.es2021,
      },
    },
    rules: {
      ...QUALITY_RULES,
    },
  },
  // Server logger is the ONLY module allowed to use console.warn and console.error
  {
    files: ["server/src/utils/logger.js"],
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
];
