# How I used Code0 to build IncidentFlow

[Back to the project](../README.md)

I used **CodeZero (Code0)** in VS Code with **OpenAI Codex** as the coding provider. I also used ChatGPT to plan prompts, interpret terminal output, review screenshots and prepare documentation. I ran the application and the verification commands locally on Windows.

## 1. Planning a private incident tracker

**Code0's contribution.** It inspected the initial repository, proposed the User and Incident models, mapped the API endpoints and identified cross-account access as a risk. That gave me a concrete test case for the ownership requirement.

**My check.** I used two accounts in separate browser sessions. I copied an incident URL from one account and tried to open it with the other. I also ran the server tests, which include a check that a different owner cannot read, edit, delete or list the incident.

**Outcome.** The second account could not access the incident. The ownership check also passed in the automated suite.

## 2. Building and testing the backend

**Code0's contribution.** It implemented the Express routes, Mongoose persistence, authentication and incident history. It separated the API from server startup so tests could use a disposable MongoDB instance.

**My check.** When dependency installation stalled in the extension, I checked npm connectivity and completed the install in PowerShell. I applied compatible dependency fixes and reran the audit. I configured the Atlas connection locally, verified the database name and opened the health endpoint. I also ran the backend tests outside the extension.

**Outcome.** The API returned `{"ready":true}`. An initial database setup hook timed out. A repeat run passed all 55 original backend tests. The final server suite reached 62 after the demo data tests were added.

## 3. Connecting the React interface to the API

**Code0's contribution.** It compared the planned screens with the actual backend. My original brief included an “Identified” status, but the API used “Monitoring”. Code0 kept the existing API vocabulary in the interface.

**My check.** I created a critical incident, moved it from Open to Investigating, Monitoring and Resolved, and reopened it. I checked that blank resolution notes were rejected and that the earlier resolution survived reopening. I also tested combined filters, sorting and the mobile layout.

**Outcome.** The timeline recorded the transitions in order. Resolving reduced the active count from 15 to 14. Reopening brought it back to 15 and kept the previous note. [View the timeline](screenshots/history.webp)

## 4. Debugging the frontend tests

**Code0's contribution.** It investigated three failures. Two involved storage access in the test environment. The search test matched “Monitoring” in both a filter and an incident badge. Code0 scoped the assertion to the intended result and added a regression test for theme switching with storage unavailable.

**My check.** I ran `npm.cmd test -w client` locally. In the browser I changed themes, refreshed, searched for an incident and combined the search with status and severity filters.

**Outcome.** The three original failures were resolved. The final local client run passed **17 tests across 3 files**. I could switch themes and filter incidents in the browser.

## 5. Checking the dashboard with fictional data

**Code0's contribution.** It helped build a development seed utility, fictional incident scenarios and tests. I needed a known distribution to check the charts, filters and summary cards against each other.

**My check.** I compared the seed totals with the displayed counts. Then I created a separate critical incident and checked which totals changed. I also ran the server suite containing the seven seed tests.

| Metric | Initial demo | After creation |
| --- | ---: | ---: |
| Total | 24 | 25 |
| Active | 14 | 15 |
| Active critical | 2 | 3 |
| Resolved | 10 | 10 |
| All critical | 4 | 5 |

**Outcome.** The initial analytics view showed 10 resolved out of 24, which rounds to 41.7%. The new critical incident increased both critical counts while leaving the resolved count unchanged. [View the initial analytics](screenshots/analytics.webp)

## What I learned

A passing build was only one part of verification. During one Code0 run, the sandbox blocked local MongoDB connections and 27 backend tests were skipped. I used the separate local PowerShell results for the final counts. The exercise also showed why a test should check the status badge on a specific incident when the same label appears in a dropdown.
