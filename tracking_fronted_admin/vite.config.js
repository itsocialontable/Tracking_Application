import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Uncomment and point this at your backend if you don't want to use
    // VITE_API_BASE_URL / CORS on the backend instead.
    // proxy: {
    //   "/api": {
    //     target: "http://localhost:4000",
    //     changeOrigin: true,
    //   },
    // },
  },
});
