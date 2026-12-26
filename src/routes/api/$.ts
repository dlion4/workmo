import { createFileRoute } from "@tanstack/react-router";

/* Splat server route: dispatches /api/* to the handler modules that were
   ported verbatim from the Next.js route handlers (standard Request/Response).
   The registry is imported lazily inside the handler so the whole API layer
   stays out of the client bundle — `server.handlers` are stripped client-side
   but a static import would still pull the modules into the shared chunk. */

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;
type Method = (typeof METHODS)[number];
type Handler = (request: Request) => Response | Promise<Response>;
type Registry = Record<string, Partial<Record<Method, Handler>>>;

let registryPromise: Promise<Registry> | undefined;
function loadRegistry(): Promise<Registry> {
  registryPromise ??= import("@/server/api-registry").then((m) => m.apiHandlers as Registry);
  return registryPromise;
}

function dispatch(method: Method) {
  return async ({ request }: { request: Request }) => {
    const pathname = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
    const handlers = await loadRegistry();
    const handler = handlers[pathname]?.[method];
    if (!handler) {
      return Response.json({ ok: false, error: "Not found" }, { status: 404 });
    }
    try {
      return await handler(request);
    } catch (err) {
      console.error(`[api] ${method} ${pathname} failed:`, err);
      return Response.json({ ok: false, error: "Internal server error" }, { status: 500 });
    }
  };
}

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: Object.fromEntries(METHODS.map((m) => [m, dispatch(m)])),
  },
});
