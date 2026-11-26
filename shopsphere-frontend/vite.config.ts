import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Use local shopsphere-frontend/.env if present, otherwise fallback to root .env
  const hasLocalEnv = fs.existsSync(path.resolve(__dirname, ".env"));
  const envDir = hasLocalEnv ? __dirname : path.resolve(__dirname, "..");

  return {
    envDir,
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
