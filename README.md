# CloudOps Sentinel — Cloud Infrastructure & DevOps Monitoring Platform

> **Educational Simulation Notice:** CloudOps Sentinel is a simulated DevOps and cloud infrastructure monitoring platform built with the MERN stack for the **Frigga Cloud Labs** technical assessment. It does **not** monitor live AWS/Azure/GCP servers or execute real CI/CD pipelines. All server telemetry, deployments, incidents, and logs are fictional demonstration data stored in MongoDB.

---

## 1. Project Introduction

**CloudOps Sentinel** is a centralized full-stack monitoring dashboard designed for DevOps and Site Reliability Engineers (SREs) to oversee server fleet health, track utilization trends, respond to automated threshold incidents, manage simulated CI/CD rollouts, and inspect centralized application logs from a single dark-themed interface.

## 2. Problem Statement

Engineering teams often struggle to correlate infrastructure health metrics, active incidents, deployment history, and application logs when they are scattered across disconnected tools. CloudOps Sentinel demonstrates how to consolidate those workflows into a clean, role-secured web application backed by a REST API and MongoDB.

## 3. Features

- **JWT Authentication & RBAC:** Secure user registration, login, logout, bcryptjs password hashing, protected frontend/backend routes, and role-based permissions (`ADMIN` vs. `ENGINEER`).
- **Infrastructure Management (CRUD):** Register, inspect, update, search, filter (by environment & health status), and remove simulated server nodes.
- **Simulated Monitoring Engine:** Periodic background scheduler updates CPU, memory, disk, and network metrics, persists historical snapshots, and recalculates server health status using configurable thresholds.
- **Automatic Incident Management:** Automatically creates `Critical` incidents when CPU/Memory/Disk exceed `90%` and **prevents duplicate unresolved incidents** for the same server and metric. Supports manual incident creation, assignment, status transitions (`Open` → `Investigating` → `Resolved`), and resolution notes.
- **Simulated CI/CD Deployments:** Queue simulated releases that progress asynchronously (`Pending` → `Running` → `Successful` / `Failed`) with pipeline step output logs and environment/status filters.
- **Centralized Log Management:** Searchable, filterable (level, server), sortable log explorer with detail inspection modal.
- **Dynamic Dashboard Analytics:** All KPIs and Recharts visualizations are computed live from MongoDB (never hardcoded). Includes a manual **"Run Monitoring Tick"** button for live demos.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, JavaScript (CommonJS), Mongoose, JWT, bcryptjs, Helmet, Morgan, CORS, dotenv |
| **Database** | MongoDB (local MongoDB or MongoDB Atlas) |
| **Testing & Tooling** | Node.js built-in test runner (`node:test`), Postman, Git, GitHub |

## 5. Architecture Diagram

```mermaid
flowchart LR
    UI["React + Vite Frontend<br/>(Tailwind + Recharts + Axios)"] -->|REST API + Bearer JWT| API["Express.js API<br/>(Helmet, CORS, Auth & RBAC)"]
    API --> CTRL["Controllers<br/>(auth, server, deployment,<br/>incident, log, dashboard)"]
    CTRL --> SVC["Services<br/>(monitoringService,<br/>incidentService,<br/>deploymentService)"]
    SVC --> DB[("MongoDB<br/>(Mongoose Models)")]
    CTRL --> DB
    SCHED["Periodic Monitoring Timer<br/>(Simulated Telemetry)"] --> SVC
```

### Spring Boot → MERN Mental Model (Interview Reference)

| Java / Spring Boot | CloudOps Sentinel (MERN) |
| --- | --- |
| `@RestController` + `@RequestMapping` | `server/routes/*.js` + `server/controllers/*.js` |
| `@Service` | `server/services/*.js` |
| `@Entity` / JPA Repository | `server/models/*.js` (Mongoose Schema & Model) |
| `JwtAuthenticationFilter` (`OncePerRequestFilter`) | `server/middleware/authMiddleware.js` (`protect`) |
| `@PreAuthorize("hasRole('ADMIN')")` | `server/middleware/roleMiddleware.js` (`authorize('ADMIN')`) |
| `@RestControllerAdvice` | `server/middleware/errorMiddleware.js` (`errorHandler`) |
| `application.properties` | `server/.env` |

## 6. Folder Structure

```text
cloudops-sentinel/
├── server/
│   ├── config/
│   │   ├── db.js                  # MongoDB connection setup
│   │   └── thresholds.js          # Configurable CPU/RAM/Disk thresholds
│   ├── controllers/               # Request/response handlers
│   ├── middleware/                # Auth, RBAC, 404, centralized error handler
│   ├── models/                    # User, Server, Metric, Deployment, Incident, Log
│   ├── routes/                    # Express route definitions
│   ├── services/                  # Monitoring, auto-incident, deployment simulation
│   ├── tests/                     # Unit tests (node:test)
│   ├── utils/                     # Metric generator, ID generator, seed script
│   ├── app.js                     # Express app configuration
│   ├── server.js                  # Entrypoint & graceful shutdown
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── components/            # Reusable badges, cards, modals, state views
│   │   ├── context/               # AuthContext, ToastContext
│   │   ├── layouts/               # DashboardLayout (Sidebar + Topbar)
│   │   ├── pages/                 # Login, Register, Overview, Infrastructure, etc.
│   │   ├── services/              # Axios instance + JWT interceptor
│   │   ├── utils/                 # Formatting & color helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
└── README.md
```

## 7. Database Design

- **User:** `name`, `email` (unique), `password` (bcrypt-hashed, `select: false`), `role` (`ADMIN` | `ENGINEER`), `jobTitle`, `isActive`
- **Server:** `serverId` (unique), `name`, `hostname`, `ipAddress` (IPv4 validated), `os`, `environment`, `region`, `cpuUtilization`, `memoryUtilization`, `diskUtilization`, `status`, `availability`, `isSimulated`, `lastCheckedAt`, `createdBy` → `User`
- **Metric:** `server` → `Server`, `cpuUtilization`, `memoryUtilization`, `diskUtilization`, `networkInMbps`, `networkOutMbps`, `isSimulated`, `recordedAt` (compound index: `{ server: 1, recordedAt: -1 }`)
- **Deployment:** `deploymentId` (unique), `appName`, `environment`, `version`, `branch`, `commitId`, `status`, `targetServer` → `Server`, `initiatedBy` → `User`, `logs[]`, `isSimulated`, `startTime`, `completionTime`
- **Incident:** `incidentId` (unique), `title`, `description`, `server` → `Server`, `metricType`, `metricValue`, `thresholdValue`, `severity`, `status`, `assignedTo` → `User`, `createdBy` → `User`, `isAutoGenerated`, `resolutionNotes`, `resolvedAt` (compound index: `{ server: 1, metricType: 1, status: 1 }`)
- **Log:** `timestamp`, `server` → `Server`, `serverName`, `appName`, `level`, `message`, `source`, `metadata`, `isSimulated`

## 8. API Documentation

Base URL: `http://localhost:5000/api`

| Module | Method | Endpoint | Access | Description |
| --- | --- | --- | --- | --- |
| Health | GET | `/health` | Public | API health check |
| Auth | POST | `/auth/register` | Public | Register a new `ENGINEER` account |
| Auth | POST | `/auth/login` | Public | Authenticate & receive JWT token |
| Auth | GET | `/auth/me` | Auth | Get current logged-in user profile |
| Auth | GET | `/auth/users` | Auth | List users (for assignment / admin view) |
| Auth | PUT | `/auth/users/:id/role` | ADMIN | Update user role or active status |
| Servers | GET | `/servers` | Auth | List/search/filter/paginate servers |
| Servers | POST | `/servers` | ADMIN | Register a new simulated server |
| Servers | GET | `/servers/:id` | Auth | Server details + recent metrics, incidents, logs |
| Servers | PUT | `/servers/:id` | ADMIN | Update server & re-evaluate health/incidents |
| Servers | DELETE | `/servers/:id` | ADMIN | Remove server and its metrics/incidents |
| Deployments | GET | `/deployments` | Auth | List/filter simulated deployments + summary |
| Deployments | POST | `/deployments` | Auth | Trigger a new simulated deployment |
| Deployments | GET | `/deployments/:id` | Auth | Deployment details & simulated step logs |
| Incidents | GET | `/incidents` | Auth | List/search/filter incidents |
| Incidents | POST | `/incidents` | Auth | Manually create an incident |
| Incidents | PUT | `/incidents/:id` | Auth | Update status, severity, assignee, notes |
| Incidents | DELETE | `/incidents/:id` | ADMIN | Delete an incident |
| Logs | GET | `/logs` | Auth | Search, filter, sort centralized logs |
| Logs | POST | `/logs` | Auth | Create a structured log entry |
| Dashboard | GET | `/dashboard/stats` | Auth | Live MongoDB-aggregated KPIs & chart series |
| Dashboard | GET | `/dashboard/metrics` | Auth | Time-series CPU/RAM/Disk utilization |
| Dashboard | POST | `/dashboard/simulate-tick` | Auth | Trigger one simulated monitoring cycle now |

## 9. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd cloudops-sentinel

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

> **Windows PowerShell Tip:** If running `npm` fails with an Execution Policy error on `npm.ps1`, use `npm.cmd` instead.

## 10. Environment Variable Setup

Create `server/.env` from `server/.env.example`:

```bash
cd server
cp .env.example .env
```

Update at least these values in `server/.env`:
- `MONGO_URI` — Your local MongoDB URI (e.g., `mongodb://127.0.0.1:27017/cloudops_sentinel`) or MongoDB Atlas connection string.
- `JWT_SECRET` — A strong random secret string (do **not** commit `.env`).
- `CLIENT_URL` — `http://localhost:5173` (default Vite origin).

Optionally copy `client/.env.example` to `client/.env` if your backend runs on a non-default URL.

## 11. Execution Instructions

```bash
# 1. Seed MongoDB with sample demonstration data (9 servers, 12 deployments, 9 incidents, 24 logs, 96 metrics)
cd server
npm run seed

# 2. Start backend API (port 5000)
npm run dev

# 3. In a second terminal, start React frontend (port 5173)
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## 12. Demo Credentials

Created by `npm run seed` inside the `server/` directory (override via `DEMO_ADMIN_PASSWORD` / `DEMO_ENGINEER_PASSWORD` in `.env` if desired):

| Role | Email | Password |
| --- | --- | --- |
| **ADMIN** | `admin@cloudops.local` | `Admin@1234` |
| **ENGINEER** | `engineer@cloudops.local` | `Engineer@1234` |

## 13. Screenshots

_Add screenshots of your running application before submitting:_
- Login screen
- Overview dashboard with Recharts analytics
- Infrastructure inventory & Server Detail view
- Simulated Deployments modal & pipeline output
- Incidents management & automatic `AUTO` alert badge
- Centralized Logs explorer

## 14. Testing Procedures

### Automated Unit Tests
```bash
cd server
npm test
```
Tests verify threshold evaluation, critical breach detection, bounded metric simulation, ID generation, RBAC `authorize` middleware, and centralized `errorHandler` status mapping.

### Manual End-to-End Checklist (UI + Postman)
1. Register a new account via `/register` and confirm role defaults to `ENGINEER`.
2. Attempt login with invalid password → expect HTTP `401`.
3. Call `GET /api/servers` without Bearer token → expect HTTP `401`.
4. Log in as `ADMIN` and register a server with CPU `94%` → verify HTTP `201`, status `Critical`, and auto-created incident.
5. Trigger **"Run Monitoring Tick"** → confirm metrics update and no duplicate unresolved incident is created for the same server/metric.
6. Log in as `ENGINEER` and try `DELETE /api/servers/:id` → expect HTTP `403`.
7. Trigger a simulated deployment → observe `Pending` → `Running` → `Successful` / `Failed`.
8. Resolve an incident and verify `resolvedAt` timestamp and dashboard count updates.
9. Verify invalid MongoDB ID (e.g., `GET /api/servers/invalid-id`) → expect HTTP `400`.

## 15. Known Limitations

- **Simulation Only:** No live cloud provider SDKs, SSH/agent telemetry, or real CI/CD runners are connected.
- **Polling Instead of WebSockets:** The frontend refreshes overview stats and active deployments via HTTP polling rather than Socket.io.
- **MongoDB Required Locally or via Atlas:** This environment does not include a pre-installed local MongoDB daemon, so `MONGO_URI` must be pointed to your own local MongoDB or Atlas cluster to seed and run full end-to-end persistence tests.
- **In-Process Timers:** Deployment simulation timers live in Node.js memory and clear on server restart.

## 16. Future Improvements

- Real-time updates via WebSockets (Socket.io) instead of HTTP polling.
- Automated integration test suite with `supertest` and `mongodb-memory-server`.
- Prometheus/OpenTelemetry exporter compatibility for real agent ingestion.
- Email/Slack webhook notifications on `Critical` incident creation.
- Export logs and incident reports to CSV/JSON.

---

### AI Development Tool – Code0 Usage Experience

_Complete each section below honestly after using the **Code0** VS Code extension during your development workflow._

#### Activity 1: Backend Architecture
- **Prompt(s) used:** _(fill in after using Code0)_
- **Observations:** _(what Code0 generated or suggested)_
- **Independent verification:** _(how you reviewed folder separation, middleware order, and error handling)_
- **Outcome:** _(what you kept, refactored, or corrected)_

#### Activity 2: REST API Development
- **Prompt(s) used:** _(fill in after using Code0)_
- **Observations:** _(how Code0 handled routing, filtering, pagination, and HTTP status codes)_
- **Independent verification:** _(Postman/curl tests performed)_
- **Outcome:** _(final endpoint behavior and improvements)_

#### Activity 3: Database Schema Development
- **Prompt(s) used:** _(fill in after using Code0)_
- **Observations:** _(schema fields, validation rules, references, and indexes)_
- **Independent verification:** _(checked MongoDB documents and duplicate prevention logic)_
- **Outcome:** _(final Mongoose schema design)_

#### Activity 4: Frontend Integration
- **Prompt(s) used:** _(fill in after using Code0)_
- **Observations:** _(Axios interceptors, AuthContext, Recharts integration, loading/error states)_
- **Independent verification:** _(tested forms, protected routes, responsive layout)_
- **Outcome:** _(UI/UX refinements made manually)_

#### Activity 5: Debugging and Testing
- **Prompt(s) used:** _(fill in after using Code0)_
- **Observations:** _(bugs or edge cases identified with Code0's assistance)_
- **Independent verification:** _(automated tests run and manual regression checks)_
- **Outcome:** _(issues resolved and lessons learned)_
