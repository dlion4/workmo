import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";

const pgStub = fileURLToPath(new URL("./src/compat/pg-stub.ts", import.meta.url));

/* pg is server-only; the isomorphic dashboard services import it transitively.
   Alias it to a stub in the client environment only — on the client the db
   Proxy throws before any query runs and services fall back to mocks anyway. */
const pgClientStub: Plugin = {
  name: "workmo:pg-client-stub",
  applyToEnvironment: (env) => env.name === "client",
  config: () => ({ resolve: { alias: { pg: pgStub } } }),
};

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  // Arena previews proxy port 3000 on *.e2b.app hosts.
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: [".e2b.app"],
  },
  plugins: [
    tailwindcss(),
    tanstackStart(), // MUST come before react()
    nitro({
      // Arena preview proxy hits the dev server from a remote host — nitro's
      // dev access-control (5-minute access codes) breaks the preview, so it
      // is disabled here. Production deploys (Vercel) are unaffected.
      devServer: { accessControl: false },
    }), // SSR → hosting output (Vercel detects TanStack Start + Nitro automatically)
    viteReact(),
    pgClientStub,
  ],
});
