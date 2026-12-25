import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxy = { "/api": process.env.DEV_API_TARGET || env.DEV_API_TARGET || "http://127.0.0.1:3001" };
  return {
    plugins: [react(), tailwindcss()],
    server: { host: env.DEV_WEB_HOST || "127.0.0.1", proxy },
    preview: { host: "127.0.0.1", proxy },
  };
});
