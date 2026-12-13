import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { resolve } from "node:path";
import { createMarkdownArticlesPlugin } from "./scripts/markdown-articles";

const basePath = process.env["VITE_BASE_PATH"];

export default defineConfig({
  base: basePath || "/",
  resolve: {
    tsconfigPaths: true,
    alias: { "@": resolve(process.cwd(), "src") },
    dedupe: ["react", "react-dom", "@tanstack/react-router"],
  },
  plugins: [
    tailwindcss(),
    createMarkdownArticlesPlugin(
      resolve(process.cwd(), "content/articles"),
      resolve(process.cwd(), "public"),
    ),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/server/**"],
          specifiers: ["server-only"],
        },
      },
      server: { entry: "server" },
      ...(basePath ? { prerender: { enabled: true, crawlLinks: true } } : {}),
    }),
    ...(!basePath ? [nitro({ preset: "cloudflare-module" })] : []),
    react(),
  ],
});
