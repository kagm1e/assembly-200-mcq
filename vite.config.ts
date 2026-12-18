import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages phục vụ project site tại /<ten-repo>/, nên bản build cho Pages
// phải dùng base tương ứng. Build/dev thường vẫn chạy ở gốc "/".
const PAGES_BASE = "/assembly-200-mcq/";

export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? PAGES_BASE : "/",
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
}));
