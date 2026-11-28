import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * A Content Security Policy for the built site. GitHub Pages can't send headers, so it's a <meta>
 * tag, added only to production builds (the dev server needs inline scripts for hot reload).
 * Everything Pillow loads is its own: scripts, the Python worker and its WebAssembly, and /api.
 *   'wasm-unsafe-eval'  Python runs as WebAssembly (Pyodide)
 *   'unsafe-inline' styles  React positions views with style attributes; styles can't run code
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self'",
  "connect-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const csp = (): Plugin => ({
  name: "pillow-csp",
  apply: "build",
  transformIndexHtml: (html) => html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
});

// BASE is set when building for GitHub Pages, which serves the app at /pillow/.
export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [react(), csp()],
  worker: { format: "es" },
  // In development, Pillow's API server (npm run server) answers /api.
  server: { proxy: { "/api": "http://localhost:8787" } },
});
