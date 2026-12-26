import globals from "globals";
import pluginJs from "@eslint/js";
import pluginReact from "eslint-plugin-react";
import pluginReactHooks from "eslint-plugin-react-hooks";
import pluginUnusedImports from "eslint-plugin-unused-imports";

const sinUso = {
  "no-unused-vars": "off",
  "unused-imports/no-unused-imports": "error",
  "unused-imports/no-unused-vars": [
    "error",
    { vars: "all", varsIgnorePattern: "^_", args: "after-used", argsIgnorePattern: "^_" },
  ],
};

export default [
  { ignores: ["dist/**", "android/**", "node_modules/**"] },
  {
    // Todo el código del juego, motor incluido.
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, __VERSION__: "readonly" },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: "18" } },
    plugins: {
      react: pluginReact,
      "react-hooks": pluginReactHooks,
      "unused-imports": pluginUnusedImports,
    },
    rules: {
      ...pluginJs.configs.recommended.rules,
      ...pluginReact.configs.flat.recommended.rules,
      ...sinUso,
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react-hooks/rules-of-hooks": "error",
    },
  },
  {
    // Pruebas, herramientas y scripts: se ejecutan en Node.
    files: ["pruebas/**/*.{js,mjs}", "herramientas/**/*.mjs", "scripts/**/*.cjs", "*.config.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.node, window: "readonly", localStorage: "readonly", document: "readonly", cancelAnimationFrame: 'readonly', requestAnimationFrame: "readonly" },
    },
    plugins: { "unused-imports": pluginUnusedImports },
    rules: { ...pluginJs.configs.recommended.rules, ...sinUso },
  },
  { files: ["scripts/**/*.cjs"], languageOptions: { sourceType: "commonjs" } },
];
