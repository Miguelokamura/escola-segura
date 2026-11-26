import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Habilita JSX do React e encaminha chamadas /api ao servidor Express local.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:3001" } }
});
