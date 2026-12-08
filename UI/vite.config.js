import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The UI runs on localhost:5173; the API stays on localhost:8000 (see src/api.js).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
