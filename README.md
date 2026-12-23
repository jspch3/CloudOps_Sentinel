# CloudOps Sentinel

**Cloud Infrastructure & DevOps Monitoring Platform (MERN Stack)**

[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%7C%20Local-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![JWT Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20RBAC-blue)](#security--rbac-model)

> **Educational Simulation Notice:** CloudOps Sentinel is a full-stack **simulation platform** developed for the **Frigga Cloud Labs** technical assessment. It does **not** monitor live AWS, Azure, or GCP infrastructure or execute real CI/CD pipelines. All servers, utilization metrics, deployments, and logs are fictional demonstration records persisted in MongoDB and clearly labeled as simulated inside the UI.

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Request & Auto-Incident Flow](#6-request--auto-incident-flow)
7. [Spring Boot to MERN Mental Model](#7-spring-boot-to-mern-mental-model)
8. [Folder Structure](#8-folder-structure)
9. [Database Design & ER Diagram](#9-database-design--er-diagram)
10. [Security & RBAC Model](#10-security--rbac-model)
11. [REST API Documentation](#11-rest-api-documentation)
12. [Installation & Environment Setup](#12-installation--environment-setup)
13. [Running the Application](#13-running-the-application)
14. [Demo Credentials](#14-demo-credentials)
15. [Screenshots](#15-screenshots)
16. [Testing & Verification Procedures](#16-testing--verification-procedures)
17. [Known Limitations & Troubleshooting](#17-known-limitations--troubleshooting)
18. [Future Improvements](#18-future-improvements)
19. [Team Members](#19-team-members)
20. [AI Development Tool – Code0 Usage Experience](#ai-development-tool--code0-usage-experience)

---

## 1. Project Introduction

**CloudOps Sentinel** is a centralized, Grafana/Datadog/CloudWatch-inspired monitoring console built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js). It lets DevOps and Site Reliability Engineers (SREs) monitor server fleet health, visualize historical CPU/memory/disk trends, respond to automatically detected threshold incidents, simulate CI/CD release lifecycles, and search centralized logs from one dark-themed dashboard.

## 2. Problem Statement

When infrastructure health metrics, incident tickets, deployment history, and application logs live in separate disconnected tools, diagnosing outages takes longer and teams miss early warning signs. CloudOps Sentinel demonstrates how to unify those four operational workflows into a single secure, maintainable, database-backed web application.

## 3. Key Features

- **JWT Authentication & Role-Based Access Control (RBAC):** Registration, login, logout, `bcryptjs` password hashing, protected React routes, Express JWT middleware, and strict `ADMIN` vs. `ENGINEER` authorization.
- **Infrastructure Inventory (Full CRUD):** Register, inspect, edit, search, filter (environment & health status), paginate, and delete simulated server nodes.
- **Simulated Monitoring Engine:** Configurable background scheduler generates realistic CPU, memory, disk, and network snapshots, stores time-series records in MongoDB, and recalculates server health status (`Healthy`, `Warning`, `Critical`, `Offline`).
- **Automatic Incident Management (with Deduplication):** Automatically creates `Critical` incidents whenever CPU, memory, or disk crosses the critical threshold (`> 90%`) and prevents duplicate unresolved (`Open` or `Investigating`) incidents for the same server and metric. Supports manual reporting, assignment, status transitions, and resolution notes.
- **Simulated CI/CD Deployments:** Queue simulated releases that progress asynchronously (`Pending` → `Running` → `Successful` / `Failed`) with pipeline step output logs, optional forced outcomes for demos, environment/status filters, and live polling.
- **Centralized Log Management:** Searchable, filterable (severity level, server), timestamp-sortable log explorer with a detail inspection modal for messages and metadata.
- **Live MongoDB-Driven Analytics:** All overview KPIs and Recharts visualizations (CPU area chart, memory area chart, deployment outcomes bar chart, incident severity donut chart) are computed dynamically from MongoDB—zero hardcoded dashboard numbers. Includes a **"Run Monitoring Tick"** button for interactive demos.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, JavaScript (ESM), Tailwind CSS 3, React Router DOM 6, Axios, Recharts, Lucide React |
| **Backend** | Node.js 22, Express 4, JavaScript (CommonJS), Mongoose 8, JSON Web Token (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan, `dotenv` |
| **Database** | MongoDB Atlas (cloud) or local MongoDB |
| **Testing & Tooling** | Node.js built-in test runner (`node:test` + `node:assert`), Postman, Git, GitHub |

## 5. System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend — React + Vite (Port 5173)"]
        UI["Pages & Recharts UI<br/>(Overview, Infrastructure, Deployments,<br/>Incidents, Logs, Settings)"]
        CTX["AuthContext + ToastContext<br/>ProtectedRoute"]
        AX["Axios Client<br/>(JWT Bearer Interceptor + 401 Handler)"]
        UI --> CTX
        UI --> AX
    end

    subgraph Server["Backend — Node.js + Express (Port 5000)"]
        MW["Middleware Pipeline<br/>(Helmet → CORS → JSON → Morgan →<br/>authMiddleware → roleMiddleware)"]
        RT["Express Routes<br/>(/api/auth, /servers, /deployments,<br/>/incidents, /logs, /dashboard)"]
        CT["Controllers<br/>(Validation, HTTP Status Codes)"]
        SV["Domain Services<br/>(monitoringService, incidentService,<br/>deploymentService)"]
        ERR["Centralized errorHandler<br/>(CastError, 11000, Validation, JWT)"]
        SCH["Background Interval Scheduler<br/>(Simulated Telemetry Tick)"]

        MW --> RT --> CT
        CT --> SV
        SCH --> SV
        CT -.->|next err| ERR
    end

    subgraph DB["Database — MongoDB Atlas / Local"]
        M[("6 Collections<br/>User · Server · Metric<br/>Deployment · Incident · Log")]
    end

    AX -->|"REST JSON + Bearer JWT"| MW
    CT --> M
    SV --> M
```

### Architectural Highlights
- **Separation of Concerns:** Routes define URLs and access rules; controllers handle HTTP input/output; services encapsulate business logic and background simulations; models enforce schema validation and indexes.
- **Testable App Factory:** Express configuration lives in `server/app.js`, separate from `server/server.js` (DB connection + HTTP listener + graceful shutdown), so routes can be tested cleanly without starting a permanent listener.
- **Graceful Shutdown:** `SIGINT` and `SIGTERM` stop the monitoring scheduler, clear deployment simulation timers, and close the HTTP server cleanly.

## 6. Request & Auto-Incident Flow

```mermaid
sequenceDiagram
    actor User as Admin / Engineer
    participant FE as React Dashboard
    participant API as Express API
    participant MON as monitoringService
    participant INC as incidentService
    participant DB as MongoDB

    User->>FE: Click "Run Monitoring Tick"
    FE->>API: POST /api/dashboard/simulate-tick (Bearer JWT)
    API->>MON: runMonitoringCycle()
    MON->>DB: Fetch all non-Offline servers
    loop For each server
        MON->>MON: Generate simulated CPU/RAM/Disk & evaluate status
        MON->>DB: Update Server snapshot & insert Metric record
        MON->>INC: checkAndCreateAutoIncidents(server, metrics)
        alt Metric > 90% Critical threshold
            INC->>DB: Find unresolved incident (server + metricType)
            alt Already exists (Open / Investigating)
                INC->>DB: Update latest metricValue (deduplicated)
            else No unresolved incident
                INC->>DB: Insert Critical Incident (isAutoGenerated: true)
                INC->>DB: Insert ERROR Log entry
            end
        end
    end
    MON-->>API: Summary (updatedServers, incidentsCreated)
    API-->>FE: 200 OK JSON
    FE->>API: Refresh /dashboard/stats & /dashboard/metrics
```

## 7. Spring Boot to MERN Mental Model

Designed to be easy to understand and explain for developers coming from Java/Spring Boot:

| Java / Spring Boot | CloudOps Sentinel (MERN) | File Location |
| --- | --- | --- |
| `@RestController` + `@RequestMapping` | Express Router + Controller | `server/routes/*.js`, `server/controllers/*.js` |
| `@Service` | Business-logic module | `server/services/*.js` |
| `@Entity` + JpaRepository | Mongoose Schema + Model | `server/models/*.js` |
| `OncePerRequestFilter` / `JwtFilter` | `protect` middleware | `server/middleware/authMiddleware.js` |
| `@PreAuthorize("hasRole('ADMIN')")` | `authorize('ADMIN')` middleware | `server/middleware/roleMiddleware.js` |
| `@RestControllerAdvice` | `errorHandler` middleware | `server/middleware/errorMiddleware.js` |
| `application.properties` | `.env` loaded via `dotenv` | `server/.env` (ignored by Git) |
| `@Scheduled` | `setInterval` scheduler with `.unref()` | `server/services/monitoringService.js` |

## 8. Folder Structure

```text
CloudOps_Sentinel/
├── .gitignore                     # Ignores node_modules, .env, dist, logs
├── README.md
├── server/
│   ├── config/
│   │   ├── db.js                  # Mongoose connection + lifecycle logging
│   │   └── thresholds.js          # Env-driven warning/critical thresholds
│   ├── controllers/
│   │   ├── authController.js      # Register, login, profile, user role mgmt
│   │   ├── serverController.js    # Server CRUD + search/filter/pagination
│   │   ├── deploymentController.js# Simulated deployments + status summaries
│   │   ├── incidentController.js  # Manual & auto incident triage/resolution
│   │   ├── logController.js       # Centralized log querying & ingestion
│   │   └── dashboardController.js # Live MongoDB KPI aggregations & metrics
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT Bearer verification
│   │   ├── roleMiddleware.js      # Role-based access check (403 on mismatch)
│   │   └── errorMiddleware.js     # AppError, 404 handler, centralized errors
│   ├── models/
│   │   ├── User.js                # Bcrypt pre-save hook, hidden password hash
│   │   ├── Server.js              # IPv4 validation, status & environment enums
│   │   ├── Metric.js              # Historical time-series snapshots
│   │   ├── Deployment.js          # Simulated CI/CD run & embedded step logs
│   │   ├── Incident.js            # Auto/manual alerts + dedupe compound index
│   │   └── Log.js                 # Centralized searchable logs
│   ├── routes/                    # auth, server, deployment, incident, log, dashboard
│   ├── services/
│   │   ├── monitoringService.js   # Periodic simulated telemetry loop
│   │   ├── incidentService.js     # Threshold breach auto-incident + dedupe
│   │   └── deploymentService.js   # Async simulated pipeline state machine
│   ├── tests/
│   │   └── backend.test.js        # Automated unit tests (node:test)
│   ├── utils/
│   │   ├── generateMetrics.js     # Bounded random walk + threshold evaluators
│   │   ├── idGenerator.js         # Prefixed entity IDs & commit hashes
│   │   └── seedData.js            # Repeatable demo data seeder
│   ├── app.js                     # Express app setup (middleware + routes)
│   ├── server.js                  # Entrypoint (DB connect + listen + shutdown)
│   ├── package.json
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/            # StatusBadge, StatCard, Modal, StateViews, ProtectedRoute
    │   ├── context/               # AuthContext, ToastContext
    │   ├── layouts/               # DashboardLayout (Sidebar, Topbar, Alerts Bell)
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── OverviewPage.jsx
    │   │   ├── InfrastructurePage.jsx
    │   │   ├── ServerDetailPage.jsx
    │   │   ├── DeploymentsPage.jsx
    │   │   ├── IncidentsPage.jsx
    │   │   ├── LogsPage.jsx
    │   │   └── SettingsPage.jsx
    │   ├── services/
    │   │   └── api.js             # Axios instance + JWT interceptor
    │   ├── utils/
    │   │   └── formatters.js      # Date, duration, utilization color helpers
    │   ├── App.jsx                # React Router configuration
    │   ├── main.jsx
    │   └── index.css              # Tailwind dark theme utility classes
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js             # Dev proxy (/api -> http://localhost:5000)
    ├── package.json
    └── .env.example
```

## 9. Database Design & ER Diagram

```mermaid
erDiagram
    USER ||--o{ SERVER : "createdBy"
    USER ||--o{ DEPLOYMENT : "initiatedBy"
    USER ||--o{ INCIDENT : "assignedTo / createdBy"
    SERVER ||--o{ METRIC : "has time-series"
    SERVER ||--o{ DEPLOYMENT : "targetServer"
    SERVER ||--o{ INCIDENT : "affected server"
    SERVER ||--o{ LOG : "emits"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash (select: false)"
        string role "ADMIN | ENGINEER"
        string jobTitle
        boolean isActive
    }
    SERVER {
        ObjectId _id PK
        string serverId UK
        string name
        string hostname
        string ipAddress "IPv4 validated"
        string os
        string environment "Development | Testing | Production"
        number cpuUtilization "0-100"
        number memoryUtilization "0-100"
        number diskUtilization "0-100"
        string status "Healthy | Warning | Critical | Offline"
        number availability
        boolean isSimulated
    }
    METRIC {
        ObjectId _id PK
        ObjectId server FK
        number cpuUtilization
        number memoryUtilization
        number diskUtilization
        number networkInMbps
        number networkOutMbps
        date recordedAt
    }
    DEPLOYMENT {
        ObjectId _id PK
        string deploymentId UK
        string appName
        string environment
        string version
        string branch
        string commitId
        string status "Pending | Running | Successful | Failed"
        array logs "step + message + timestamp"
        date startTime
        date completionTime
    }
    INCIDENT {
        ObjectId _id PK
        string incidentId UK
        string title
        string description
        ObjectId server FK
        string metricType "CPU | Memory | Disk | Availability | Manual"
        number metricValue
        number thresholdValue
        string severity "Low | Medium | High | Critical"
        string status "Open | Investigating | Resolved"
        boolean isAutoGenerated
        date resolvedAt
    }
    LOG {
        ObjectId _id PK
        date timestamp
        ObjectId server FK
        string serverName
        string appName
        string level "INFO | WARNING | ERROR | DEBUG"
        string message
        string source
    }
```

### Key Indexes
- `Metric`: `{ server: 1, recordedAt: -1 }` and TTL index `{ recordedAt: 1 }` (`METRIC_RETENTION_DAYS`, default `30`).
- `Incident`: `{ server: 1, metricType: 1, status: 1 }` — accelerates auto-incident deduplication checks.
- `Server`: `{ environment: 1, status: 1 }` — speeds up filtered inventory views.
- `Deployment`: `{ environment: 1, status: 1, createdAt: -1 }` — fast deployment history filtering.
- `Log`: `{ level: 1, timestamp: -1 }`, text index on `{ message, appName }`, and TTL index `{ timestamp: 1 }` (`LOG_RETENTION_DAYS`, default `30`).

## 10. Security & RBAC Model

- **Password Storage:** `bcryptjs` with salt rounds (`10`) in Mongoose `pre('save')`. `password` uses `select: false` and is stripped in `toJSON` / `toObject` transforms so hashes are never returned in API responses.
- **No Hardcoded Secrets:** `JWT_SECRET` and `MONGO_URI` are read exclusively from environment variables (`server/.env`). `.gitignore` excludes all `.env` files.
- **Privilege Escalation Prevention:** Self-registration (`POST /api/auth/register`) always assigns `role: 'ENGINEER'`, ignoring any client-supplied role field.
- **Self-Lockout Prevention:** Admins cannot deactivate or demote their own active account.
- **HTTP Hardening:** `helmet()` security headers, restricted CORS origin (`CLIENT_URL`), 1 MB JSON body limit.

| Capability | `ADMIN` | `ENGINEER` |
| --- | :---: | :---: |
| View dashboard, servers, deployments, incidents & logs | Yes | Yes |
| Trigger simulated monitoring tick | Yes | Yes |
| Create simulated deployments | Yes | Yes |
| Create, assign, update & resolve incidents | Yes | Yes |
| Register, update & delete servers | Yes | No (`403`) |
| Delete incidents | Yes | No (`403`) |
| Manage user roles & account status | Yes | No (`403`) |

## 11. REST API Documentation

Base URL: `http://localhost:5000/api`  
All protected endpoints require header: `Authorization: Bearer <jwt_token>`

| Module | Method | Endpoint | Access | Description |
| --- | --- | --- | --- | --- |
| **Health** | `GET` | `/health` | Public | API status, uptime, DB state & simulation mode |
| **Auth** | `POST` | `/auth/register` | Public | Register a new `ENGINEER` account (rate-limited) |
| **Auth** | `POST` | `/auth/login` | Public | Authenticate & receive JWT token (rate-limited) |
| **Auth** | `GET` | `/auth/me` | Auth | Get currently authenticated user |
| **Auth** | `GET` | `/auth/users` | Auth | List users (for assignment / admin view) |
| **Auth** | `PUT` | `/auth/users/:id/role` | `ADMIN` | Update user role or active flag |
| **Servers** | `GET` | `/servers` | Auth | List servers (`?search=&environment=&status=&page=&limit=`) |
| **Servers** | `POST` | `/servers` | `ADMIN` | Register a server & trigger threshold evaluation |
| **Servers** | `GET` | `/servers/:id` | Auth | Server details with recent metrics, incidents & logs |
| **Servers** | `PUT` | `/servers/:id` | `ADMIN` | Update server details or simulated metrics |
| **Servers** | `DELETE` | `/servers/:id` | `ADMIN` | Delete server and its associated metrics/incidents |
| **Deployments** | `GET` | `/deployments` | Auth | List deployments (`?environment=&status=&search=`) + summary |
| **Deployments** | `POST` | `/deployments` | Auth | Trigger simulated deployment lifecycle |
| **Deployments** | `GET` | `/deployments/:id` | Auth | Deployment details & pipeline step output |
| **Incidents** | `GET` | `/incidents` | Auth | List incidents (`?severity=&status=&server=&search=`) |
| **Incidents** | `GET` | `/incidents/alerts` | Auth | Active critical incidents + warning servers + counts |
| **Incidents** | `POST` | `/incidents` | Auth | Manually create an incident |
| **Incidents** | `PUT` | `/incidents/:id` | Auth | Update status, severity, assignee, or resolution notes |
| **Incidents** | `DELETE` | `/incidents/:id` | `ADMIN` | Delete an incident |
| **Logs** | `GET` | `/logs` | Auth | Search/filter/sort logs (`?level=&server=&search=&sort=`) |
| **Logs** | `POST` | `/logs` | Auth | Ingest a structured log entry |
| **Dashboard** | `GET` | `/dashboard/stats` | Auth | Live MongoDB-computed KPIs, distributions & thresholds |
| **Dashboard** | `GET` | `/dashboard/metrics` | Auth | Time-series CPU/RAM/Disk data (`?serverId=&limit=`) |
| **Dashboard** | `GET` | `/dashboard/costs` | Auth | Simulated monthly/annual cloud cost & right-sizing hints |
| **Dashboard** | `POST` | `/dashboard/simulate-tick` | Auth | Run one simulated monitoring cycle on demand |

> **Importable Postman Collection:** Import [`docs/CloudOps_Sentinel.postman_collection.json`](docs/CloudOps_Sentinel.postman_collection.json) into Postman. Running **Auth → Login (Admin)** automatically saves the JWT token into `{{token}}` for all protected requests.

### Standard Error Responses
| HTTP Code | Cause |
| --- | --- |
| `400` | Missing/invalid fields, Mongoose validation failure, malformed JSON, or invalid MongoDB `ObjectId` |
| `401` | Missing, invalid, or expired JWT token; invalid login credentials |
| `403` | Authenticated user lacks required role (`ENGINEER` accessing `ADMIN` endpoint) |
| `404` | Resource or API route not found |
| `409` | Duplicate unique record (e.g., email or `serverId`) |

## 12. Installation & Environment Setup

```bash
# 1. Clone the repository
git clone https://github.com/jspch3/CloudOps_Sentinel.git
cd CloudOps_Sentinel

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

> **Windows PowerShell note:** If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` instead of `npm`.

### Configure Environment Variables

Copy `server/.env.example` to `server/.env`:

```bash
cd server
cp .env.example .env    # PowerShell: Copy-Item .env.example .env
```

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Fill in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/cloudops_sentinel?retryWrites=true&w=majority
JWT_SECRET=<your-generated-96-char-hex-secret>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
MONITORING_ENABLED=true
MONITORING_INTERVAL_MS=30000
THRESHOLD_CPU_WARNING=75
THRESHOLD_CPU_CRITICAL=90
THRESHOLD_MEMORY_WARNING=75
THRESHOLD_MEMORY_CRITICAL=90
THRESHOLD_DISK_WARNING=80
THRESHOLD_DISK_CRITICAL=90
```

Optionally copy `client/.env.example` to `client/.env` if deploying frontend and backend separately (`VITE_API_URL=https://your-api-domain/api`).

## 13. Running the Application

```bash
# 1. Seed MongoDB with sample data (2 users, 9 servers, 96 metrics, 12 deployments, 9 incidents, 24 logs)
cd server
npm run seed

# 2. Start backend API (http://localhost:5000)
npm run dev

# 3. In a second terminal, start React frontend (http://localhost:5173)
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

### Option B: Run with Docker Compose

```bash
# Override JWT_SECRET before starting containers
export JWT_SECRET="$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")"
docker compose up --build
```
- Frontend (Nginx): **http://localhost:8080**
- Backend API: **http://localhost:5000/api/health**

## 14. Demo Credentials

Seeded by `npm run seed` (fictional local demo accounts; override with `DEMO_ADMIN_PASSWORD` / `DEMO_ENGINEER_PASSWORD` in `.env` if needed):

| Role | Email | Password |
| --- | --- | --- |
| **ADMIN** | `admin@cloudops.local` | `Admin@1234` |
| **ENGINEER** | `engineer@cloudops.local` | `Engineer@1234` |

## 15. Screenshots

### Login Page
![CloudOps Sentinel Login Page](docs/screenshots/01-login.png)

### Overview Dashboard (KPIs, Recharts & Cloud Cost Summary)
![CloudOps Sentinel Overview Dashboard](docs/screenshots/02-overview.png)

### Infrastructure Inventory
![CloudOps Sentinel Infrastructure Inventory](docs/screenshots/03-infrastructure.png)

### Simulated CI/CD Deployments
![CloudOps Sentinel Deployments](docs/screenshots/04-deployments.png)

### Incident Management (Auto Alerts & MTTR)
![CloudOps Sentinel Incident Management](docs/screenshots/05-incidents.png)

### Centralized Logs Explorer
![CloudOps Sentinel Centralized Logs](docs/screenshots/06-logs.png)

## 16. Testing & Verification Procedures

### Automated Unit Tests
```bash
cd server
npm test
```
Verified **17/17 passing** with Node.js built-in test runner:
- **Core (`backend.test.js` — 7 tests):** `clamp` bounds & rounding, `evaluateServerStatus` thresholds, `detectCriticalBreaches`, `generateSimulatedMetrics`, `idGenerator`, `authorize` RBAC middleware, and `errorHandler` status mapping (`400`, `409`, `AppError`).
- **Incidents & MTTR (`incidents.test.js` — 5 tests):** `calculateIncidentMetrics` (empty, resolved-only, mixed statuses) and `detectRecoveries` threshold recovery detection.
- **Monitoring, Cost & Security (`monitoring.test.js` — 5 tests):** `escapeRegex` sanitization, `estimateServerMonthlyCost`, `calculateFleetCostSummary` savings hints, missing-utilization regression guard (added after CodeZero review), and `createRateLimiter` (`429` + `Retry-After`).

### Live End-to-End API Verification (MongoDB Atlas)
Verified against a live MongoDB Atlas cluster after running `npm run seed`:
- `POST /api/auth/login` (wrong password) → `401`
- `POST /api/auth/login` (`ADMIN`) → `200`, password hash excluded
- `POST /api/auth/login` (`ENGINEER`) → `200`
- `GET /api/servers` (no token) → `401`
- `GET /api/servers/invalid-id` → `400`
- `DELETE /api/servers/:id` (`ENGINEER`) → `403`
- `GET /api/dashboard/stats` → `200` (computed live from MongoDB)
- `GET /api/dashboard/metrics` → `200` (`12` time-series points)
- `GET /api/servers`, `/deployments`, `/incidents`, `/logs` → `200` (`9`, `12`, `9`, `24` records)
- Frontend production build (`client`: `npm run build`) → succeeded (`2077 modules transformed`, route code-split with main bundle at `257.87 kB`)

### Suggested Postman Workflow
1. Call `POST /api/auth/login` as `ADMIN`, copy `token`.
2. Call `POST /api/servers` with `cpuUtilization: 94` → verify `status: "Critical"` and an auto-created incident in `GET /api/incidents`.
3. Call `POST /api/dashboard/simulate-tick` → verify metrics update without creating duplicate unresolved incidents for the same server/metric.
4. Call `POST /api/deployments` with `simulatedOutcome: "Failed"` → poll `GET /api/deployments/:id` after 6 seconds to observe `Failed` + rollback log.
5. Call `PUT /api/incidents/:id` with `status: "Resolved"` → verify `resolvedAt` is populated and dashboard `active` count decrements.

## 17. Known Limitations & Troubleshooting

- **Simulation Only:** No live cloud agents, SSH telemetry, Kubernetes integration, or real CI/CD runners are connected.
- **Polling Instead of WebSockets:** The UI refreshes active deployments and overview analytics via HTTP polling rather than Socket.io.
- **In-Process Deployment Timers:** Simulated deployment state transitions run in Node.js memory and clear if the server restarts mid-run.
- **ISP DNS SRV Issue (`querySrv EBADRESP`):** Some local/ISP DNS resolvers fail SRV lookups for `mongodb+srv://` URLs on Windows. If you encounter `querySrv EBADRESP`, either switch your network DNS to `8.8.8.8` / `1.1.1.1`, or resolve the cluster's shard hostnames via `nslookup -type=SRV _mongodb._tcp.<cluster-host> 8.8.8.8` and use the standard `mongodb://` replica-set URI in `server/.env`.

## 18. Future Improvements

- Real-time push updates via WebSockets (Socket.io).
- Automated API integration tests using `supertest` and `mongodb-memory-server` in GitHub Actions CI.
- Email/Slack webhook notifications on `Critical` incident creation.
- Prometheus/OpenTelemetry ingestion adapter for optional real telemetry.

## 19. Team Members

| Developer | GitHub | Modules & Contributions |
| --- | --- | --- |
| **Surya** | [`@jspch3`](https://github.com/jspch3) | Core MERN architecture, cloud cost monitoring (`GET /api/dashboard/costs`, `costCalculator.js`), safe regex search escaping, offline server handling, API rate limiting, MongoDB TTL indexes, Docker/nginx/docker-compose setup, enriched health check, and GitHub Actions CI workflow. |
| **Manasa** | [`@manasachinta7777`](https://github.com/manasachinta7777) | Incident metric recovery logging (`checkAndLogRecoveries`), active alerts API (`GET /api/incidents/alerts`) and upgraded notification bell (critical incidents + warning servers), MTTR & auto/manual incident analytics (`incidentMetrics.js`, `IncidentsPage.jsx`), unit tests (`incidents.test.js`), cloud cost dashboard widget (`CostSummaryCard.jsx`), CSV/JSON export utility (`exportData.js`), and route code-splitting (`App.jsx`). |

---

### AI Development Tool – Code0 Usage Experience

I installed and used the **CodeZero (`frigga.code0`)** VS Code extension (connected via OpenRouter free model in `asks first` mode) on the `cloudops-sentinel` repository across five real review and testing activities:

#### Activity 1: Backend Architecture
- **Prompt(s) used:** *"Explain how server/app.js separates middleware, routes, and centralized error handling, and suggest one improvement for production."*
- **Observations:** CodeZero accurately mapped the Express pipeline (security/CORS/body-parser/Morgan middleware → route modules → `notFound` and `errorHandler` registered last) and suggested keeping error responses sanitized without leaking stack traces in production.
- **Independent verification:** Opened `server/app.js` and `server/middleware/errorMiddleware.js` directly. Caught two minor inaccuracies in CodeZero's reply: `AppError` is defined in `errorMiddleware.js` (not lines 6–13 of `app.js`), and `errorHandler` already restricts stack traces to `NODE_ENV === 'development'`.
- **Outcome:** Confirmed the existing separation of concerns is already production-safe for stack traces; no unnecessary rewrite was needed.

#### Activity 2: REST API Development
- **Prompt(s) used:** *"Review getIncidentAlerts and getIncidents in server/controllers/incidentController.js for edge cases, HTTP status codes, and input validation."*
- **Observations:** CodeZero mapped the request to `getActiveAlerts` (`GET /api/incidents/alerts`) and `getIncidents` (`GET /api/incidents`), confirmed regex escaping via `buildSafeSearchRegex` and centralized error handling, and noted two gaps: `getIncidents` silently defaults non-numeric `page`/`limit` values instead of returning `400`, and `getActiveAlerts` queries `Warning` servers without a `.limit(...)` cap.
- **Independent verification:** Verified both endpoints live against MongoDB Atlas (`GET /api/incidents/alerts` → `200`, `{ critical: 6, warning: 1, total: 7 }`; `GET /api/servers?search=[prod` → `200`, safe regex with no crash) and inspected `incidentRoutes.js` to confirm `/alerts` is mounted before `/:id`.
- **Outcome:** Documented pagination strict validation and warning-server query capping as sensible hardening improvements for larger fleets.

#### Activity 3: Database Schema Development
- **Prompt(s) used:** *"Explain the compound and TTL indexes in server/models/Incident.js and server/models/Metric.js, and check if any index is redundant or could slow down writes."*
- **Observations:** CodeZero traced index usage across controllers and services, confirming the `Incident` compound index `{ server: 1, metricType: 1, status: 1 }` directly serves deduplication checks in `incidentService.js`. For `Metric`, it highlighted mild redundancy between the standalone `server` index and `{ server: 1, recordedAt: -1 }`, and noted write amplification from maintaining `recordedAt` in both the compound and TTL indexes at high ingest rates.
- **Independent verification:** Checked `Metric.js`, `Incident.js`, `dashboardController.js`, and `serverController.js` directly (and previously removed duplicate `index: true` declarations when smoke testing raised Mongoose warnings).
- **Outcome:** Kept the current indexes for assessment-scale workloads and noted monthly time-partitioned collections as the production upgrade path if ingest throughput grows significantly.

#### Activity 4: Frontend Integration
- **Prompt(s) used:** *"Review how client/src/components/CostSummaryCard.jsx calls /api/dashboard/costs, handles loading/error states, and renders Recharts. Suggest one UX or accessibility improvement."*
- **Observations:** CodeZero traced the full flow (`api.js` Bearer token interceptor → `res.data.data` → inline loading/empty/error states → Recharts `BarChart` with custom tooltip) and recommended adding `role="img"` / `aria-label` on the chart wrapper and `aria-labelledby` on KPI cards for screen-reader accessibility.
- **Independent verification:** Confirmed `GET /api/dashboard/costs` returns `200` with live MongoDB Atlas estimates (`$458.63/mo`, `$5,503.56/yr`, `1` savings recommendation) and inspected `02-overview.png` locally after seeding.
- **Outcome:** Validated the existing error/loading states and noted the ARIA accessibility labels as a clean additive improvement.

#### Activity 5: Debugging and Testing
- **Prompt(s) used:** *"Check server/utils/costCalculator.js for edge cases (unknown regions, offline servers, missing fields) and suggest one additional unit test for server/tests/monitoring.test.js."*
- **Observations:** CodeZero flagged unknown regions silently falling back to multiplier `1.0`, case sensitivity on `Offline`, unknown environments falling through in `byEnvironment`, and recommended adding a regression test verifying that omitted `cpuUtilization`/`memoryUtilization` fields do not trigger false-positive right-sizing recommendations. (It initially stated `undefined < 30` was `true` before correcting itself to `false` in JS.)
- **Independent verification:** Verified `costCalculator.js` behavior directly, added the suggested missing-utilization regression test to `server/tests/monitoring.test.js`, and ran `npm test` in `server/`.
- **Outcome:** All **17/17** backend unit tests pass, locking in the guarantee that missing telemetry is never treated as low utilization.
