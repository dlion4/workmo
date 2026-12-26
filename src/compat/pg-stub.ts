/* Browser stub for `pg` — aliased in for client builds only.
   The isomorphic services import @/job-dashboard/db which constructs a Pool
   at module scope; on the client the Proxy throws before any query runs, so
   this stub only needs to satisfy the import without pulling Node built-ins
   (net/tls/crypto) into the browser bundle. */

export class Pool {
  constructor(_config?: unknown) {}
  connect(): Promise<never> {
    return Promise.reject(new Error("pg is server-only"));
  }
  query(): Promise<never> {
    return Promise.reject(new Error("pg is server-only"));
  }
  end(): Promise<void> {
    return Promise.resolve();
  }
  on(): this {
    return this;
  }
  removeListener(): this {
    return this;
  }
  removeAllListeners(): this {
    return this;
  }
}

export class Client extends Pool {}

export default { Pool, Client };
