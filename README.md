# OpsBoard — DevOps Operations Dashboard

> A lightweight, unified DevOps operations console to observe microservice health, track CI/CD deployments, record operational events, and inspect Kubernetes cluster workloads.

---

## 🏗️ Architecture Overview

```
                      +-----------------------------+
                      | React 18 + Vite Frontend   |
                      | (Tailwind CSS, Dashboard UI)|
                      +--------------+--------------+
                                     |
                          REST API / JWT Auth
                                     v
+------------------+  HTTP API   +---+-------------------------+
| CI/CD Pipelines  | ----------> | Express.js API Server       |
| (GitHub Actions) |             | (Node.js + TypeScript)      |
+------------------+             +-------------+---------------+
                                               |
                                     Pool Query / DDL
                                               v
+------------------+  Probe      +-------------+---------------+
| Monitored Svcs   | <---------- | Async Health Worker         |
| (/health URLs)   |             | (Node.js Daemon)            |
+------------------+             +-------------+---------------+
                                               |
                                               v
                                 +-------------+---------------+
                                 | PostgreSQL 16 Store         |
                                 +-----------------------------+
```

---

## 📁 Repository Structure

```
OpsBoard/
├── .github/
│   └── workflows/ci.yml         # GitHub Actions CI/CD automated test & build
├── backend/                     # Node.js + Express REST API & Health Worker
│   ├── src/
│   │   ├── config/              # PostgreSQL pool & environment configuration
│   │   ├── controllers/         # Auth, Services, Deployments, Health, Events, K8s
│   │   ├── middleware/          # JWT auth, CI/CD API token auth, error handler
│   │   ├── migrations/          # 001_initial_schema.sql & runner
│   │   ├── routes/              # Express API routers
│   │   ├── services/            # Event engine & resilient K8s client
│   │   ├── worker/              # Asynchronous health monitoring loop
│   │   ├── app.ts               # Express application
│   │   └── server.ts            # Entry point & DB auto-migration check
│   ├── Dockerfile               # Production API image
│   ├── Dockerfile.worker        # Background worker image
│   └── package.json
├── frontend/                    # React 18 + TypeScript + Vite SPA
│   ├── src/
│   │   ├── components/          # Navbar, Sidebar, StatusBadge
│   │   ├── context/             # JWT AuthContext
│   │   ├── pages/               # Dashboard, Services, Deployments, Events, K8s, Auth
│   │   ├── services/            # Axios API client
│   │   ├── App.tsx              # Protected routing
│   │   └── main.tsx
│   ├── Dockerfile               # Nginx production image
│   ├── nginx.conf
│   └── package.json
├── k8s/                         # Production Kubernetes manifests
│   ├── namespace.yaml
│   ├── configmap.yaml
│   ├── postgres.yaml
│   ├── backend.yaml
│   ├── worker.yaml
│   ├── frontend.yaml
│   └── ingress.yaml
├── docker-compose.yml           # Complete local development stack
├── SDLC.md                      # OpsBoard Software Development Life Cycle specification
└── README.md                    # Project documentation & operational runbook
```

---

## 🚀 Quick Start with Docker Compose (Recommended)

Start PostgreSQL, Backend API, Monitoring Worker, and React Frontend with one command:

```bash
docker compose up --build
```

- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend REST API**: [http://localhost:5001](http://localhost:5001)
- **API Health Probe**: [http://localhost:5001/health](http://localhost:5001/health)

---

## 💻 Local Development Setup (Without Docker)

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 16+ running locally on port 5432

### 2. Configure Environment
```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

### 3. Backend Setup
```bash
cd backend
npm install
npm run migrate    # Applies SQL schema
npm run dev        # Starts API on http://localhost:5001
```

In a second terminal, start the background health checker:
```bash
cd backend
npm run dev:worker # Starts periodic health probes
```

### 4. Frontend Setup
In a third terminal:
```bash
cd frontend
npm install
npm run dev        # Starts Vite dev server on http://localhost:3000
```

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/register` | Create developer account | Public |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT | Public |
| `GET` | `/api/auth/me` | Fetch authenticated profile | Bearer JWT |
| `GET` | `/api/services` | List all monitored services with status | Bearer JWT |
| `POST` | `/api/services` | Register a new service to monitor | Bearer JWT |
| `GET` | `/api/services/:id` | Get service metrics and history | Bearer JWT |
| `DELETE` | `/api/services/:id` | Remove service from monitoring | Bearer JWT |
| `GET` | `/api/health/summary` | Overall system health count | Bearer JWT |
| `POST` | `/api/deployments` | CI/CD deployment webhook ingestion | `x-api-key` or JWT |
| `GET` | `/api/deployments` | List deployment releases | Bearer JWT |
| `GET` | `/api/events` | Stream operational events audit feed | Bearer JWT |
| `GET` | `/api/k8s/overview` | Read-only Kubernetes cluster state | Bearer JWT |

---

## 📘 Operational Runbook & Failure Simulation

### 1. Registering a Service
1. Open the dashboard at [http://localhost:3000](http://localhost:3000) and register/login.
2. Navigate to **Services** -> **Add Service**.
3. Enter name: `payment-gateway`, health URL: `https://httpbin.org/status/200`.
4. The worker will probe the service. You will see its status transition to `HEALTHY`.

### 2. Simulating an Outage
1. Update or create a service with health URL: `https://httpbin.org/status/500`.
2. Within 30 seconds, the worker flags the service as `DOWN`.
3. Check the **Events Log**: A `HEALTH_FAILURE` critical incident event is recorded automatically.
4. The **Dashboard** alert banner shifts to `Critical / Degraded`.

### 3. Observing Automatic Recovery
1. Change the health URL back to `https://httpbin.org/status/200`.
2. Next probe cycle, the worker detects the recovery and automatically emits a `HEALTH_RECOVERY` event.
3. The service status updates to `HEALTHY`.

---

## ☸️ Kubernetes Deployment

Deploy to a Kubernetes cluster using the provided manifests:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/worker.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml
```

