import { defineConfig } from "vite";
import path from "node:path";

const offlineRoot = __dirname;
const projectRoot = path.resolve(offlineRoot, "..");

export default defineConfig({
  root: offlineRoot,
  base: "./",
  publicDir: path.resolve(offlineRoot, "public"),
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: [
      {
        find: /^@\/lib\/bible-links$/,
        replacement: path.resolve(offlineRoot, "src/shims/bible-links.ts"),
      },
      { find: /^next\/link$/, replacement: path.resolve(offlineRoot, "src/shims/link.tsx") },
      {
        find: /^next\/navigation$/,
        replacement: path.resolve(offlineRoot, "src/shims/navigation.ts"),
      },
      { find: "@", replacement: path.resolve(projectRoot, "src") },
    ],
  },
  build: {
    outDir: path.resolve(projectRoot, "android/app/src/main/assets/www"),
    emptyOutDir: true,
    target: "es2020",
    sourcemap: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
