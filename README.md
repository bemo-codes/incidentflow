# IncidentFlow

**Track a service incident from the first report through recovery and reopening.** IncidentFlow is a MERN application for engineers who want to see which issues need attention, what changed during an investigation and how a previous fix worked.

**[Try demo](https://incidentflow-d1fg.onrender.com/demo)** · [Sign in](https://incidentflow-d1fg.onrender.com/login) · [Run locally](#run-locally) · [Try the workflow](#try-the-workflow) · [Screenshots](#screenshots) · [Test results](#test-results) · [Code0 development notes](docs/AI_USAGE.md)

Explore 24 fictional incidents without an account. Open **Production database connections time out**, record a resolution and reopen it to see the notes in its timeline. Demo changes stay in your browser tab. **Reset demo** restores all 24 incidents and **Exit demo** clears your changes.

[Create an account](https://incidentflow-d1fg.onrender.com/register) to save incidents in a private workspace. The first visit after a period of inactivity can take about a minute while Render starts the service.

![IncidentFlow overview with two active critical incidents at the top of the queue and a severity breakdown](docs/screenshots/overview.webp)

*Fictional demo data. The queue puts critical incidents first. The dashboard distinguishes two active critical incidents from four critical incidents overall.*

## What you can do

- **Triage issues.** Search by incident ID, title or service. Combine status and severity filters, change the sort order and page through results.
- **Record a resolution.** Create, edit or delete incidents. Follow timestamped status changes and record what fixed the issue. Reopening keeps earlier resolution notes in the timeline.
- **See the whole account.** Dashboard counts and analytics cover all of your incidents, even when the list is filtered.
- **Keep accounts separate.** Each user has a private incident list. The server checks ownership on reads and writes.
- **Work across devices.** Use the responsive layout, collapsible sidebar, keyboard command palette and light, dark or system theme.

## Run locally

Use Node.js 22.12 or later with npm, Git and either a running local MongoDB instance or a MongoDB Atlas development database. The commands below use Windows PowerShell.

### 1. Install the workspaces

```powershell
git clone https://github.com/bemo-codes/incidentflow.git
cd incidentflow
npm.cmd ci
```

Run commands from the repository root. On macOS or Linux, use `npm` in place of `npm.cmd` and `cp` in place of `Copy-Item`.

### 2. Configure the server

On a fresh checkout, copy the example and generate a signing secret locally.

```powershell
Copy-Item server/.env.example server/.env
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Open `server/.env` in a local editor. Paste the generated value after `JWT_SECRET=`. Keep the file and the generated value private.

| Variable | Local configuration |
| --- | --- |
| `PORT` | `5000`, the port targeted by the Vite proxy |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/incidentflow` for a running local database, or your Atlas URI with the `incidentflow` database selected |
| `JWT_SECRET` | The random value generated above |
| `JWT_EXPIRES_IN` | `1h` |
| `NODE_ENV` | `development` |

For Atlas, allow your current IP and use a database user with `readWrite` access to `incidentflow`. Keep the cluster hostname and options from Atlas. Encode reserved characters in the URI credentials. Keep secrets out of the client, screenshots and commits.

### 3. Start the app

```powershell
npm.cmd run dev
```

Open the **Local** URL printed by Vite. The port may vary. Check [API readiness](http://localhost:5000/api/health) for `{"ready":true}`. To run the two workspaces in separate terminals, use `npm.cmd run dev:server` and `npm.cmd run dev:client`.

## Try the workflow

A fresh account starts empty. You can try the full workflow with a single incident.

1. Register a test account and create **AWS EC2 instance unreachable** for the **Infrastructure** service. Set severity to **Critical** and describe the failed health checks.
2. Refresh the browser. Find the incident by searching for `EC2` and selecting **Critical**.
3. Change **Open → Investigating → Monitoring**. Try to resolve with blank notes to check validation.
4. Enter “Restored the service configuration and verified that health checks pass.” Resolve the incident. Check that the active count drops by one.
5. Reopen the incident, refresh and read the timeline. The current status should be **Open** and the previous resolution should still be visible.
6. For an ownership check, open a private browser window, register a second account and visit the first account's incident URL. The incident should be inaccessible.

## Screenshots

The first three views show the same 24 fictional incidents. The timeline shows a separate incident created during manual testing.

### Find an incident

![Search, filters, severity badges and status labels in the incident list](docs/screenshots/incidents.webp)

### Check the numbers

![Analytics showing 10 resolved out of 24 incidents, a resolution rate of 41.7 percent](docs/screenshots/analytics.webp)

### Reopen without losing the previous fix

![Timeline showing the original resolution note followed by a return to Open](docs/screenshots/history.webp)

## Architecture

| Layer | Implementation | Responsibility |
| --- | --- | --- |
| Client | React, Vite, React Router, Recharts, CSS | Routes, forms, session state, charts and API requests |
| API | Node.js, Express, Zod | Authentication, input validation, ownership checks, status transitions and statistics |
| Storage | MongoDB, Mongoose | Users, incidents, resolution notes and embedded history |
| Tests | Vitest, React Testing Library, jsdom, Supertest, mongodb-memory-server | Component behavior and API workflows against a disposable database |

During development, Vite forwards `/api` calls to Express. The server uses an HTTP-only cookie for the session, checks the authenticated user and scopes database queries to that account. A status change updates the incident and its history together. The client then refreshes the relevant views.

In the [deployed version](https://github.com/bemo-codes/incidentflow/tree/deploy/render), Express serves the React build and the API from the same origin. On Render, `/api/health` reports whether the database connection is ready. The `/demo` routes use the same screens with a browser-only data source. Demo incidents never reach the account API or MongoDB. Edits survive refresh in session storage when available. If storage is blocked, a refresh restores the original samples.

After building locally, run `node server/scripts/checkBuild.js` to check direct links, static assets and API responses without an Atlas connection.

See the [API guide](docs/api.md) for request formats and the [testing guide](docs/TESTING.md) for additional checks.

## Test results

A fresh clone of [the application before deployment](https://github.com/bemo-codes/incidentflow/commit/885587c1d1632b6e8f76fcfed8aeba95462df5c9) passed **79 tests across 12 files** on Windows. The demo update adds three frontend tests covering filters, edits, session isolation and storage failures. The following checks ran on the demo update unless marked otherwise.

| Command | Recorded result |
| --- | --- |
| `npm.cmd test -w server` | 62 passed across 9 files on Windows before deployment. The demo update passed 35 tests across 6 files in the deployment workspace. The other 27 require a disposable MongoDB instance. |
| `npm.cmd test -w client` | 20 passed across 4 files |
| `npm.cmd run lint` | Passed |
| `npm.cmd run build` | Passed |
| `node server/scripts/checkBuild.js` | Passed for account and demo routes |
| `npm.cmd audit` | 0 vulnerabilities reported in the Windows check |

Run `npm.cmd test` for the combined suite. Database tests use a disposable MongoDB instance. The first run needs access to download the MongoDB binary, a writable cache and local loopback connections. If the first run times out, check the download and rerun once it completes. Skipped tests do not count as passes.

## AI development experience

I used the **CodeZero (Code0) VS Code extension with OpenAI Codex** for planning, backend development, React integration, debugging and demo data. I checked the generated work in PowerShell and through the browser. The most useful check was reopening a resolved incident and confirming that the earlier explanation remained in its timeline.

[Five activities, independent checks and outcomes](docs/AI_USAGE.md)

## Limitations

- Incident reports are entered manually. The app does not poll cloud infrastructure or detect outages automatically.
- Workspaces are private to individual accounts. Shared team queues, on-call schedules and external notifications are outside this version.

Built by [Shivam Kurlekar](https://github.com/bemo-codes).
