# RDE System Documentation

## Overview

RDE is a browser-based Research, Development and Extension workflow system. It provides public landing and account pages, authenticated workspaces for different user roles, research and extension submissions, evaluation, approvals, RDE Office reporting, document handling, and administrative tools.

The project is a PHP application with a JavaScript ES-module frontend. PHP serves the application shell and handles both page routing and form-based API requests. MySQL stores application records; integrations include Google Drive for document storage and SMTP email for notifications.

## Architecture

```text
Browser
  ├─ index.html and client/index.js
  ├─ role-specific JavaScript components
  └─ POST requests to PHP endpoints
         │
         ▼
PHP front controller (index.php)
  ├─ static files → served directly
  ├─ page paths → server/routes.php → index.html or PHP page
  └─ API paths → server/routes.php → PHP handlers
         │
         ├─ MySQL through MySQLi (server/db.php)
         ├─ Google Drive service (config/driver_config.php)
         └─ SMTP mailer (server/Mailer/)
```

The frontend is not built through a package script: `index.html` loads `/client/index.js` as a native ES module. The client creates and mounts page components into the `#root` element. The PHP router returns `index.html` for the application page routes, while API routes include their PHP handler.

## Frontend

### Bootstrap and navigation

- `index.html` defines the application shell, styling and third-party browser libraries, then loads `client/index.js`.
- `client/index.js` maps URL prefixes to public and authenticated role components. Role modules are loaded lazily and cached.
- Before rendering a protected route, the client calls `/sessionCheck` to validate the current session and retrieve the username. An invalid session is redirected to `/account/Login`.
- The role components provide their own navigation and page-level modules. Most requests use the shared `Request` helper in `client/lib/lib.js`; some components call `fetch` directly.

### Main workspaces

| Workspace | Main frontend module | Primary capabilities represented in the UI |
| --- | --- | --- |
| Public and account | `client/component/landingComponent/`, `client/component/login.js` | Landing page, login/signup, event information and account support |
| Administrator | `client/component/admin.js`, `client/component/adminComponent/` | Accounts, events, external accounts, files, document logs, recommendations, overrides and announcements |
| Researcher / CAPSU user | `client/component/user.js`, `client/component/researcherComponent/` | Research/activity submissions, proposals, communications, accomplishment reports, monitoring and settings |
| Research chair | `client/component/researchChair.js`, `client/component/researchChairComponent/` | Research-chair submission and account settings |
| Extension chair | `client/component/extensionUser.js`, `client/component/extensionComponent/` | Extension submissions, files, approvals, resubmissions and settings |
| Evaluator | `client/component/evaluator.js`, `client/component/evaluatorComponent/` | Assigned entries, entry review, comments and scoring |
| RDE Office | `client/component/rdeStaff/script/rde.js`, `client/component/rdeStaff/script/` | Research lifecycle, monitoring, accomplishment reports, utilization, certification, summaries and communication |
| Shared utilities | `client/component/otherComponent/`, `client/lib/` | Document viewing, chat, comments, announcements, common UI/request helpers |

`client/style/` and component-specific style directories contain the application styles. `client/Files/`, `client/SystemFiles/`, and related folders are used for client-side file-related resources; server-side handlers and Google Drive integration manage submitted or shared documents.

## Backend

### Routing

- `index.php` serves known static-file extensions directly. Other requests are passed to `server/router.php` and `server/routes.php`.
- `server/router.php` provides method-specific route helpers (`get`, `post`, `put`, `patch`, `delete`, and `any`) and matches URL segments to handler files.
- `server/routes.php` declares application page paths and API paths. Most APIs are registered as `POST`; `/certification` is registered for any method.
- Page routes generally return the shared `index.html`; the client then selects the appropriate page component based on the URL.

### API areas

The API is a collection of PHP handlers, not a versioned REST API. Most requests submit form fields (often `FormData` or URL-encoded fields) and receive JSON or a handler-specific response.

| Area | Representative paths | Purpose |
| --- | --- | --- |
| Authentication and account | `/loginAuth`, `/sessionCheck`, `/logout`, `/register`, `/evaluatorReg`, `/researchChairAuth`, `/extensionChairAuth`, `/rdeStaff`, `/externalauth` | Login, session checks, registration and role-specific authentication |
| Submission and workflow | `/uploadResearchFile`, `/uploadFacultyDocs`, `/uploadExtensionDocs`, `/approval`, `/endorsement`, `/recommendation`, `/requestDocs`, `/overridedocs` | Upload, route, approve, endorse, request or override workflow documents |
| Communication and administration | `/communication`, `/chat`, `/comments`, `/announcements`, `/settings`, `/deadline`, `/eventRequest`, `/eventState` | Messaging, comments, announcements, settings, event and deadline management |
| Documents and file operations | `/filesSend`, `/inboxFile`, `/scanDocs`, `/checkDoc`, `/documentLog`, `/submissionLogs`, `/generateZip`, `/filesUmd` | File transfer and viewing, checks, document logs and archive generation |
| Evaluation and ranking | `/scoreSheet`, `/scoreboard`, `/score_rank`, `/ranking`, `/criteria`, `/requestcat`, `/entrycount`, `/abstain` | Evaluation criteria, scoring, entry counts, ranking and abstentions |
| RDE reporting | `/dashboard`, `/summary`, `/proposedresearch`, `/completeresearch`, `/ongoingresearch`, `/quarterlyMonitoring`, `/publication`, `/api/publications`, `/citationResearch`, `/patentresearch`, `/utilization`, `/certification` | RDE dashboards, research records, monitoring and accomplishment reporting |

The full route-to-handler mapping is maintained in `server/routes.php`. Handler implementation is divided between the top-level `server/` directory and the `server/rde/`, `server/researchChairAPI/`, `server/extensionAPI/`, and other feature directories.

### Authentication and data

- PHP sessions are used to track authenticated users and role-related session data.
- Login and role routing are implemented in `server/authToken.php` and `server/auth.php`; session validity checks are handled by `server/session.php`.
- Most data access uses MySQLi and the shared connection settings in `server/db.php`. There is no project-wide migration runner; `server/migrations/2026_12_19_report_pages.sql` adds the tables for the RDE publication and citation report pages and must be applied to the configured database before those APIs are used.
- Application behavior and permissions are implemented across individual endpoint handlers. The client-side protected-route check is a navigation safeguard, not a substitute for authorization checks in API handlers.

### External services and files

- `config/driver_config.php` wraps the Google Drive API. Its service-account file and Drive folder configuration must be supplied for Drive-backed functionality.
- `server/Mailer/` contains email templates and the SMTP mailer. Account, workflow, and other features may send notifications.
- Some handlers also write files under server-side file directories. Review those handlers and deployment permissions before changing upload paths or storage behavior.
- Configuration and service credentials are environment-specific. Keep secrets out of source control and documentation; configure them using the deployment's approved secret-management process.

## Local development

The checked-in `Start-RDE.bat` is a Windows/XAMPP-oriented helper. It checks for a local MySQL database, starts MySQL when needed, starts PHP's built-in server on `127.0.0.1:8000`, and opens the login page. Its project and XAMPP locations are machine-specific and may need adjustment for another workstation.

At a minimum, local operation requires:

1. PHP with the MySQLi extension and a reachable MySQL server.
2. The expected RDE database and schema, configured for the local environment.
3. Apply `server/migrations/2026_12_19_report_pages.sql` to the configured database before using the publication and citation report pages.
4. PHP Composer dependencies from `composer.json` when the required libraries are not already installed.
5. Google Drive service-account configuration for Drive-dependent actions.
6. Valid SMTP configuration for outgoing email.

The root `package.json` lists browser-side utility libraries but does not define build, test, or development scripts. The application currently loads its client code directly in the browser.

## Repository map

| Path | Contents |
| --- | --- |
| `index.php`, `index.html` | PHP front controller and browser application shell |
| `client/` | Frontend bootstrap, role workspaces, components, styles and assets |
| `server/` | PHP routing, API handlers, mailer, migrations and RDE feature handlers |
| `config/` | Google Drive integration and related configuration/helpers |
| `utils/` | Shared JavaScript utilities |
| `composer.json`, `composer.lock` | PHP dependency declarations and lock file |
| `package.json`, `package-lock.json` | Browser-side JavaScript dependency declarations and lock file |
| `Start-RDE.bat` | Local Windows/XAMPP startup helper |

## Maintenance notes

- Add or change API URL mappings in `server/routes.php` and keep frontend callers aligned with those paths and request fields.
- Publication and citation report APIs are restricted to authenticated RDE Office sessions; apply the related database migration before using them.
- Add page URLs to the PHP route table and, when needed, map their URL prefix to the right component in `client/index.js`.
- Preserve role-specific navigation and session assumptions when changing authentication or routing.
- Validate file handling, email, and Drive-dependent workflows with the relevant local service configuration; they cannot be fully exercised from the frontend alone.
- This guide describes the checked-in structure. Confirm deployed settings, database schema, and enabled integrations with the environment owner before deployment or operational changes.
