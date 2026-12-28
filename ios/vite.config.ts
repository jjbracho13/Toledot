import { defineConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const iosRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: iosRoot,
  base: "./",
  publicDir: path.resolve(iosRoot, "public"),
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: [
      {
        find: /^@\/lib\/bible-links$/,
        replacement: path.resolve(iosRoot, "src/shims/bible-links.ts"),
      },
      { find: /^next\/link$/, replacement: path.resolve(iosRoot, "src/shims/link.tsx") },
      {
        find: /^next\/navigation$/,
        replacement: path.resolve(iosRoot, "src/shims/navigation.ts"),
      },
      { find: "@", replacement: path.resolve(iosRoot, "shared") },
    ],
  },
  build: {
    outDir: path.resolve(iosRoot, "dist/web"),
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
