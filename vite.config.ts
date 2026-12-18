import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const p = id.replace(/\\/g, "/");
          if (p.includes("node_modules")) {
            if (p.includes("react-router")) return "router";
            if (p.includes("react-dom") || p.includes("/react/")) return "react-vendor";
            return "vendor";
          }
          if (p.includes("/data/questions")) return "data-questions";
        },
      },
    },
  },
});
