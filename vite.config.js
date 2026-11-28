import { fileURLToPath,URL } from "node:url";
import   react from "@vitejs/pluglin-react";
import { defineConfig } from "vite";


export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});