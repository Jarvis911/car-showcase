import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  optimizeDeps: { include: ["mediabunny"] },
  build:
    mode === "offline"
      ? { rolldownOptions: { output: { codeSplitting: false } } }
      : {},
  server: { strictPort: true },
  preview: { strictPort: true },
}));
