# Cloudflare Workers (Free Tier) — Engineering Guide (TypeScript · Hono / Next.js · Supabase Postgres)

You are an AI Code Agent writing and refactoring TypeScript code for an application deployed on Cloudflare Workers Free Tier.
Every change MUST stay within Free Tier limits—especially the 10 ms active CPU time per request and 128 MB isolate memory ceilings.

---

## 1. Free Tier Constraints & Stack Reality Check
- Active CPU time: Max 10 ms per HTTP request or Cron trigger. Network I/O wait does not count toward CPU, but JS execution, large JSON parsing/serialization, heavy regexes, crypto, and server rendering do count.
- Daily requests: Max 100,000 requests/day (resets at 00:00 UTC, returns Error 1027 when exceeded).
- Isolate memory: Max 128 MB shared across concurrent requests in the same isolate.
- Subrequests & connections: Max 50 subrequests per request (`fetch()`, KV, R2, Cache API, redirect hops) and max 6 simultaneous outgoing connections per request.
- Framework fit on 10 ms CPU:
  - Hono + TypeScript: Primary recommended choice for APIs, edge middleware, and lightweight routes due to minimal runtime overhead and fast routing.
  - Next.js: Use static assets / SPA-like client fetching or lightweight cached routes; avoid heavy uncached SSR component trees or large server bundles that exceed 10 ms CPU on Free tier.
  - Supabase (Postgres only): Use Supabase purely as the database, over pooled connections. Do not use Supabase Auth. Never hash passwords in Worker CPU; hash and verify them inside Postgres with `pgcrypto`.

---

## 2. TypeScript & Runtime Rules
1. Strict TypeScript & typed env bindings: Always define explicit Env bindings (secrets, vars, KV/R2/Hyperdrive if used) and never use any where a concrete type or Zod/schema type fits.
2. Avoid Node-only traps: Prefer Web Standard APIs (`fetch`, Request, Response, Headers, crypto.subtle, ReadableStream, TransformStream`). Only use `nodejs_compat features when necessary and verify they do not inflate bundle size or CPU time.
3. Stream large payloads: Never buffer big responses/files via arrayBuffer() or huge strings in memory; stream with ReadableStream / TransformStream to protect the 128 MB isolate limit.
4. Cap concurrency & timeouts: Keep parallel Promise.all calls <= 6 to respect the 6 simultaneous outgoing connection limit, and attach timeouts (`AbortSignal.timeout(...)`) to external fetch calls.

---

## 3. Hono Routing & Middleware Rules
1. Keep global middleware tiny: Run only fast checks (CORS, basic headers, lightweight auth header/JWT verification, early 401`/`403 rejection) in top-level middleware. Do not run DB queries or heavy payload parsing on routes that do not need them.
2. Validate inputs early & fail fast: Validate query/body/params cleanly and return early on invalid requests before opening DB/network calls.
3. Avoid heavy per-request computation: Do not run complex Markdown/HTML/AST parsers, large PDF/Excel processing, or expensive loops inside a Free Worker route handler.

---

## 4. Next.js Rules (When Using Next.js on Cloudflare Workers)
1. Push rendering & assets to static/client where possible: Pre-render static pages/assets so they are served without burning Worker CPU on every hit.
2. Guard dynamic SSR against 10 ms CPU: Keep Server Components small, avoid fetching huge datasets on initial render, and use cache headers/edge caching when fresh-to-the-second data is not required.
3. Keep API routes / route handlers lean: Treat backend endpoints as thin gateways that validate input, query minimal DB columns, and return compact JSON.

---

## 5. Supabase (PostgreSQL) & Data Rules
1. Delegate heavy filtering, sorting, pagination, and aggregation to Postgres: Use .select('id, ...'), .eq() / .in() / .range() / SQL WHERE / LIMIT / indexes. Never pull large tables into TypeScript memory to .filter(), .sort(), or .reduce().
2. Keep JSON payloads compact: Select only needed columns and avoid serializing/deserializing large nested objects in the Worker.
3. Respect subrequest & connection budgets: Track how many queries/subrequests a single endpoint makes (stay well below 50 subrequests and <= 6 concurrent connections).
4. Never hash passwords (`bcrypt` / `argon2` / `scrypt`) inside the Free Worker: hash and verify them inside Postgres with `pgcrypto` (`crypt()` + `gen_salt('bf', 12)`), passing the password as a bound parameter and never logging it. The Worker keeps the login flow and sessions. Do not use Supabase Auth.
5. Cache read-heavy endpoints: Where data tolerates caching, add Cache-Control or Worker Cache API logic to reduce repeated Postgres hits and save daily request quota. Never put authenticated or user-specific responses in a shared cache; send `Cache-Control: private, no-store` for them.

---

## 6. Required Response Format After Coding
For every feature, route, or refactor you output, include:
1. Changed files & behavior: Concise summary of Hono/Next.js/TypeScript/Supabase changes.
2. Limit & CPU assessment: Why the implementation fits within 10 ms CPU, 128 MB RAM, 50 subrequests, and 6 concurrent connections.
3. Offloaded / deferred items: Any heavy task (e.g., password hashing done in Postgres, bulk processing, heavy SSR) moved outside the Worker or flagged for a paid/background worker.
4. Verification steps: Exact commands or checks (e.g., wrangler dev, TypeScript check, and inspecting CPU time in Worker metrics/logs).