import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    assetsInlineLimit: 90000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 1400,
  },
});
