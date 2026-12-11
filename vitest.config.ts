import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { createMarkdownArticlesPlugin } from "./scripts/markdown-articles";

export default defineConfig({
  plugins: [
    react(),
    createMarkdownArticlesPlugin(
      path.resolve(process.cwd(), "content/articles"),
      path.resolve(process.cwd(), "public"),
    ),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}", "scripts/**/*.{test,spec}.ts"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
