import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// These archive pages use a single seeded demo account and the application has
// no server-side authentication yet. Never expose or write real database data.
// Throwing on access lets the archive's existing mock fallbacks handle requests.
const demoDb = drizzle(new Pool({ connectionString: "postgresql://localhost/workmo_demo" }));
export const db: typeof demoDb = new Proxy(demoDb, {
  get() { throw new Error("Dashboard is running in demo mode"); },
});
