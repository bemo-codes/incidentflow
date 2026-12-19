# IncidentFlow API

Use same-origin requests under /api. Send JSON with Content-Type application/json and X-IncidentFlow set to 1 on every POST, PATCH and DELETE. Send the session cookie on private requests. Cross-site fetches are refused. The JSON limit is 32 KiB. Errors return a JSON object with an error string.

| Method | Path | Result |
| --- | --- | --- |
| GET | /health | ready boolean, 200 when connected or 503 |
| POST | /auth/register | name, email and password create a session, 201 |
| POST | /auth/login | email and password start a session, 200 |
| GET | /auth/me | current user, 200 |
| POST | /auth/logout | clears the cookie, 204 |
| POST | /incidents | creates an Open incident, 201 |
| GET | /incidents | owner’s incidents and pagination, 200 |
| GET | /incidents/stats | all owner counts regardless of filters, 200 |
| GET | /incidents/:id | one incident including history, 200 |
| PATCH | /incidents/:id | updates supplied fields, 200 |
| DELETE | /incidents/:id | deletes one incident, 204 |

## Accounts

Name is 1–80 trimmed characters. Email is trimmed and lowercased, up to 254 characters. Passwords require at least eight characters and at most 72 UTF-8 bytes. Registration, login and me return user with id, name and email. Login and registration share a 20-request limit per IP per 15 minutes per process.

The incidentflow cookie is HttpOnly and SameSite Strict with Secure in production. Logout clears the browser cookie. A previously copied JWT remains usable until expiration while its user exists. Immediate revocation would require server-side session state or token version checks.

## Incidents

Example creation body

```json
{
  "title": "Gateway outage",
  "description": "Failed probes",
  "service": "Payments",
  "severity": "Critical"
}
```

All four fields are required. Trimmed title, description and service allow 1–150, 1–5000 and 1–100 characters respectively. Severity is Low, Medium, High or Critical. Creation, detail and update wrap the document in incident. Use its MongoDB _id in paths and its INC-prefixed incidentId for display and search.

PATCH accepts one or more creation fields and optionally status. Open, Investigating and Monitoring can move to any other status. Resolving requires status Resolved and resolutionNotes of 1–2000 trimmed characters in the same request. A resolved incident can reopen only to Open. Reopening clears resolvedAt and resolutionNotes while retaining historical notes. Repeating the current status is invalid. The server owns identifiers, owner, timestamps, version and history.

List parameters include case-insensitive literal search across title, service and incidentId (1–100 characters), status, severity, page (1–10000), limit (1–100) and sort (newest or oldest). Defaults are page 1, limit 20 and newest. Ties use _id. The response contains incidents without history and pagination with page, limit, total and pages.

Stats return total, open, investigating, monitoring, resolved, active, activeCritical, byStatus and bySeverity. Active includes all unresolved incidents. Distributions include zero counts.

## Failure handling

Invalid input returns 400, missing or invalid sessions 401, forbidden requests 403, missing or foreign records 404, duplicates and conflicting concurrent saves 409, oversized bodies 413 and rate limits 429. Unexpected errors return 500 with no internal details. On a conflict fetch the current incident before retrying. Optimistic concurrency catches overlapping server reads and saves. It cannot detect an outdated client edit submitted after another save has finished.
