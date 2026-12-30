import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// PJ's server only accepts browsers on the real sites, so local previews reach
// it through this address instead. Questions asked locally cost the same as real ones.
const proxy = {
  "/chat-api": {
    target: "https://sqhjzyzhw2.execute-api.ap-southeast-2.amazonaws.com",
    changeOrigin: true,
    rewrite: () => "/chat",
    configure: (server) => server.on("proxyReq", (request) => request.removeHeader("origin")),
  },
};

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: mode === "development" ? { "import.meta.env.VITE_CHAT_API": JSON.stringify("/chat-api") } : {},
  server: { proxy },
  preview: { proxy },
}));
