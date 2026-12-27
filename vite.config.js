import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  optimizeDeps: { include: ["mediabunny"] },
  build:
    mode === "offline"
      ? { rolldownOptions: { output: { codeSplitting: false } } }
      : {
          rolldownOptions: {
            input: { studio: "index.html", canyon: "canyon/index.html" },
          },
        },
  server: { strictPort: true },
  preview: { strictPort: true },
}));
