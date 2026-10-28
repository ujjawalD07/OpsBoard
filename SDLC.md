# OpsBoard — Software Development Life Cycle (SDLC)
## Specific SDLC for MVP: A practical build plan for a DevOps operations dashboard

### 1. Executive Summary
OpsBoard is a lightweight DevOps operations dashboard designed to give developers and small engineering teams one place to understand service health, deployments, operational events, and basic Kubernetes state. The MVP is intentionally narrow: it should prove the end-to-end workflow of deploying services, observing them, detecting failures, recording events, and displaying the operational state through a web dashboard.

**MVP outcome**: A working system in which a CI/CD pipeline can report a deployment to OpsBoard, OpsBoard can monitor the service, detect an unhealthy state, create an operational event, and show the current state on the dashboard.

#### Core Modules
- **Authentication**: Register, login, logout, protected APIs.
- **Dashboard**: System health summary, services, deployments, events.
- **Services**: Service catalog and metadata (CRUD).
- **Deployments**: Ingest and track deployment events from CI/CD.
- **Health Monitoring**: Periodic asynchronous HTTP health checks.
- **Operational Events**: Chronological activity feed for incidents, recoveries, and deployments.
- **Kubernetes**: Read-only cluster, pod, and deployment inspection.

---

### 2. SDLC Seven-Stage Process
1. **Requirements**: PRD, scope, testable acceptance criteria.
2. **Architecture**: Clean decoupled design, REST contracts, PostgreSQL schema.
3. **Implementation**: Vertical slices (Auth -> Services -> UI -> Deployments -> Worker -> Events -> K8s -> Hardening).
4. **Testing**: Unit, API integration, worker simulation, E2E.
5. **CI/CD**: GitHub Actions pipeline for testing, linting, and Docker container builds.
6. **Deployment**: Docker Compose for local dev, Kubernetes manifests for production/staging.
7. **Operations**: Observability, health probes, structured logging, runbooks.

