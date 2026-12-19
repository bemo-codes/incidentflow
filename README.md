# incidentflow
A full-stack cloud incident management platform built with the MERN stack for reporting, tracking, investigating and resolving infrastructure incidents.

## Local development on Windows

Use Node 22.12 or later and npm workspaces. From the repository root on a fresh checkout run `npm.cmd ci` once. Skip installation when the dependencies are already present.

Copy `server/.env.example` to `server/.env` only if you need a new local configuration. Set a unique random JWT_SECRET of at least 32 characters and a development MONGODB_URI. Keep credentials out of Git. The server accepts NODE_ENV values development, test and production. Production cookies require HTTPS. JWT_EXPIRES_IN accepts a positive number and s, m, h or d.

```powershell
npm.cmd run dev
```

The React scaffold proxies /api to localhost port 5000. Keep the Vite proxy and server PORT aligned. Use `npm.cmd run dev:server` or `npm.cmd run dev:client` for one workspace. Check readiness at /api/health. See the [API guide](docs/api.md).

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
