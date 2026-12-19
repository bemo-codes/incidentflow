# Phase 2 verification report

1. **Scope** — Phase 2 backend and minimal React scaffold on `code0/incidentflow-phase-2-backend`. See [developer-verified local results](TESTING.md).
2. **Dependencies** — `npm.cmd ls --depth=0` exited 0 for both workspaces. No reinstall. The lockfile SHA-256 before and after was `DF4D954F5CCE381370F9E6BAF2BEBD69DD5A8416E518336C7DAD554241036415`. The user reported a clean audit separately.
3. **Client** — The scaffold proxies /api to port 5000. Native Vite config loading resolved an esbuild parent-directory permission error.
4. **Service** — The developer confirmed Atlas connectivity, Express startup on port 5000 and a ready health response. Signal handling was reviewed in code only.
5. **Identity** — Normalized unique email, bcrypt password hashes, expiring JWT cookies and an explicit public user shape. Production cookie flags and invalid sessions passed in process.
6. **Request controls** — Strict input schemas, custom header for writes, cross-site refusal, Helmet, JSON limits, private response cache controls and a shared login/registration limiter. Rate limiting is per process.
7. **Ownership** — The session supplies the owner. Reads, updates, deletes and lists filter by owner. The developer’s passing suite included two-account isolation.
8. **Lifecycle** — New incidents start Open. Resolving stores notes and a timestamp. Reopening clears the current resolution and preserves history. A mocked collection verified a single owner- and version-filtered update.
9. **Search** — Escaped title, service and ID search combines with status and severity. Pagination sorts by creation date then ID. Detail responses include history.
10. **Dashboard** — The owner match precedes grouping. Totals include zero-count categories. Active critical excludes resolved incidents. Tests verified calculation using mocked aggregate rows.
11. **Isolation** — Tests generate disposable secrets and use only the URI from MongoMemoryServer. No Atlas or development credentials were used. The binary cache is under node_modules.
12. **Automated results** — The developer verified 55 passing tests in eight files in 17.25 seconds, with zero failures or skips. This includes concurrent updates, failed writes, cookie sessions and dashboard aggregation.
13. **Other checks** — Lint exited 0. Vite transformed 26 modules and built in 1.32 seconds. Git whitespace checks passed for tracked changes. Git ignored server/.env. No generated build output appeared in status. No commit, push or deployment.
14. **Troubleshooting** — The first local setup timed out after 120 seconds. A rerun passed without changes. See [testing notes](TESTING.md) for the separate sandbox restrictions.
15. **Interview questions**
    - **Why embed history?** MongoDB can update status and history atomically in one document. Long histories increase document size, so list queries omit them.
    - **How are simultaneous changes handled?** Mongoose includes the loaded version in the write filter and increments it. A stale save returns 409. Detecting stale client state across requests would also require a client version precondition.
    - **Why require a header with cookies?** Browsers can attach cookies automatically. A custom header forces cross-origin browser writes through a preflight that the API does not authorize.
    - **Does logout revoke a copied JWT?** Clearing the cookie ends that browser session. Revoking other copies before expiration would require server-side state.
