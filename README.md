# incidentflow
A full-stack cloud incident management platform built with the MERN stack for reporting, tracking, investigating and resolving infrastructure incidents.

## Local development on Windows

Use Node 22.12 or later and npm workspaces. From the repository root on a fresh checkout run `npm.cmd ci` once. Skip installation when the dependencies are already present.

Copy `server/.env.example` to `server/.env` only if you need a new local configuration. Set a unique random JWT_SECRET of at least 32 characters and a development MONGODB_URI. Keep credentials out of Git. The server accepts NODE_ENV values development, test and production. Production cookies require HTTPS. JWT_EXPIRES_IN accepts a positive number and s, m, h or d.

```powershell
npm.cmd run dev
```

The React scaffold proxies /api to localhost port 5000. Keep the Vite proxy and server PORT aligned. Use `npm.cmd run dev:server` or `npm.cmd run dev:client` for one workspace. Check readiness at /api/health. See the [API guide](docs/api.md).

## Fictional demo incidents

The optional seed command targets only the existing account `shivam.demo@example.com`. It never runs at startup. It inserts fictional incidents for demonstrations and does not create or change accounts.

Run from the repository root in a development PowerShell session. For the offline preview, set the mode only if the shell has no mode already.

```powershell
if (!(Test-Path Env:NODE_ENV)) { $env:NODE_ENV = 'development' }
npm.cmd run seed:demo -- --dry-run
```

The preview validates the 24 scenarios with the server validators, transition logic and Mongoose model. It uses a temporary ObjectId in memory and prints the planned distribution. It neither loads the environment file nor connects to MongoDB, so it cannot check account existence or count records already inserted.

Before confirming, verify that the local server configuration and any shell overrides point to a **development database**. Environment labels cannot detect a production URI mistakenly configured as development. Use the normal server settings, including explicit `NODE_ENV=development`, and ensure the application has initialized its unique incident ID index. Register the demo account through the app first if necessary. Never put credentials on the command line.

```powershell
npm.cmd run seed:demo -- --confirm
```

The confirmation flag authorizes insertion. Missing or mixed flags are refused. The write path loads the normal server settings, rejects non-development modes in the shell or file and stops if the demo account or required unique index is missing. It selects the owner by email and uses the stored ObjectId.

Each scenario has a stable key. Its key and owner ID determine an `INC-` identifier with 16 uppercase hexadecimal digits. Matching records are skipped even if edited. A conflicting owner stops the run. The unique index protects concurrent runs. Inserts are sequential, so an interruption can leave a partial set. Rerun after correcting the issue to insert only missing IDs. A deleted demo incident will be recreated on a later run. Existing timestamps are never refreshed.

For an initially empty demo account, expect 24 incidents created within the previous 30 days, 14 active including 2 critical, and 10 resolved. Two active histories retain earlier resolution notes. Existing incidents contribute separately to dashboard totals.

| Status | Count | Severity | Count |
| --- | ---: | --- | ---: |
| Open | 5 | Critical | 4 |
| Investigating | 5 | High | 7 |
| Monitoring | 4 | Medium | 8 |
| Resolved | 10 | Low | 5 |

Run `npm.cmd test -w server -- tests/seedDemo.test.js` for isolated seed checks without database access.

## Verification

```powershell
npm.cmd ls --depth=0
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Tests use disposable secrets and start MongoDB through mongodb-memory-server. They require no .env or Atlas access. Allow time for the first MongoDB binary download from fastdl.mongodb.org. The integration suite needs local loopback and a writable node_modules cache. It fails if the isolated database cannot start.

For checks that need neither networking nor a running database, run the following. This subset exercises the HTTP stack in process and mocks database operations.

```powershell
npm.cmd test -w server -- tests/app.test.js tests/private.test.js tests/isolation.test.js tests/history.test.js tests/query.test.js
```
