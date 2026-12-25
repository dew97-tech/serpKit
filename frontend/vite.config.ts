import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// FastAPI serves ../ui at /static and ../ui/index.html at /, so the built
// viewer is committed and the Python quick start needs no Node.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/static/" : "/",
  plugins: [react()],
  build: { outDir: "../ui", emptyOutDir: true, assetsInlineLimit: 0 },
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
}));
