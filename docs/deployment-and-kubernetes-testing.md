
# Deployment and Kubernetes Testing

## 1. Overview

This document describes the containerisation and Kubernetes deployment of the AI API Resilience Evaluation system.

The deployment consists of four main application components:

- React frontend
- Express API
- Mock model service
- PostgreSQL database

Docker is used to package the application components into containers. Docker Compose provides a local multi-container environment, while Kubernetes manages the application deployments, service communication, health checks, resource constraints and persistent database storage.

The Kubernetes deployment was performed using the Kubernetes cluster provided by Docker Desktop.

## 2. Docker Containerisation

### 2.1 Application Images

Separate Docker images were created for the frontend, API and mock model service. A PostgreSQL image was also published for the deployment environment.

The images are hosted publicly on GitHub Container Registry (GHCR).

| Component | Image |
|---|---|
| Frontend | `ghcr.io/mohamedrashadh22/ai-api-resilience-client:1.0.0` |
| API | `ghcr.io/mohamedrashadh22/ai-api-resilience-api:1.0.0` |
| Mock model service | `ghcr.io/mohamedrashadh22/ai-api-resilience-mock-model:1.0.0` |
| PostgreSQL | `ghcr.io/mohamedrashadh22/ai-api-resilience-postgres:18-alpine` |

The frontend uses a multi-stage Docker build. The React application is built in a Node.js environment and served using Nginx.

The API and mock model service use separate Node.js containers.

### 2.2 Docker Compose

Docker Compose was configured to run the following services:

- `client`
- `api`
- `mock-model-service`
- `db`

The Compose configuration establishes service dependencies and health checks. The API waits for PostgreSQL and the mock model service to become healthy before starting.

PostgreSQL data is stored in a Docker-managed volume to retain database files across container restarts.

The Compose environment uses internal service names for communication between containers.

## 3. Kubernetes Deployment Architecture

### 3.1 Namespace

All application resources are deployed in a dedicated Kubernetes namespace:

`ai-resilience`

This separates the project's resources from other workloads in the cluster.

### 3.2 Deployments

Four Kubernetes Deployments were created:

| Deployment | Responsibility |
|---|---|
| `client` | Serves the React frontend using Nginx |
| `api` | Handles API requests and resilience strategies |
| `mock-model-service` | Simulates model-service responses and failures |
| `postgres` | Stores experiment results and request measurements |

The application containers retrieve their configuration through Kubernetes environment variables.

### 3.3 Services

Kubernetes ClusterIP Services provide internal communication between application components.

| Service | Port | Purpose |
|---|---:|---|
| `client` | 80 | Frontend access |
| `api` | 3000 | API communication |
| `mock-model-service` | 4001 | Mock model communication |
| `db` | 5432 | PostgreSQL communication |

The frontend uses Nginx as a reverse proxy to forward API requests to the Kubernetes API Service.

The API communicates with the mock model service and PostgreSQL through their internal Kubernetes Service names.

### 3.4 Application Configuration

The API Deployment uses the following environment configuration:

- `NODE_ENV=production`
- `PORT=3000`
- `MODEL_SERVICE_URL=http://mock-model-service:4001`
- `DB_HOST=db`
- `DB_PORT=5432`
- `DB_NAME=ai_api_resilience_db`
- `DB_USER=postgres`

The database password is provided through a Kubernetes Secret named `ai-resilience-db`.

Sensitive credentials are not embedded in the application image or Deployment manifest.

## 4. PostgreSQL Persistent Storage

A Kubernetes PersistentVolumeClaim named `postgres-pvc` was configured with a requested capacity of 2 GiB.

The PostgreSQL Deployment mounts the persistent storage at:

`/var/lib/postgresql`

The PersistentVolumeClaim successfully reached the `Bound` state.

A database persistence test was performed by deleting the running PostgreSQL pod and allowing Kubernetes to create its replacement.

After the replacement pod became ready, a previously stored experiment and its request measurements remained accessible through the application.

This verified that the database data was retained across PostgreSQL pod replacement.

## 5. Health Checks and Resource Management

### 5.1 Readiness and Liveness Probes

Readiness and liveness probes were configured for the application containers.

The API uses the `/health` endpoint for both probes.

The mock model service uses its `/health` endpoint.

The frontend uses an HTTP check against `/`.

PostgreSQL uses `pg_isready` to verify database availability.

Readiness probes determine whether a container should receive traffic. Liveness probes help Kubernetes identify containers that need to be restarted.

### 5.2 API Resource Requests and Limits

The API Deployment defines the following resource configuration:

| Resource | Request | Limit |
|---|---:|---:|
| CPU | 100m | 500m |
| Memory | 128Mi | 512Mi |

These values provide Kubernetes with resource scheduling requirements and container resource boundaries.

The configuration was verified using `kubectl describe deployment api -n ai-resilience`.

These are configured resource values, not measurements of actual CPU or memory consumption.

## 6. Kubernetes Deployment and Resilience Testing

The following infrastructure-level tests were performed.

### 6.1 API Pod Recovery

The running API pod was deleted manually.

Kubernetes detected the missing pod and created a replacement through the Deployment controller.

The replacement pod reached the `Running` and ready state.

The frontend health endpoint continued to return a successful API health response after recovery.

### 6.2 Mock Model Service Recovery

The running mock model service pod was deleted.

Kubernetes created a replacement pod.

After the replacement became ready, a generation request was submitted through the frontend.

The API successfully communicated with the recovered mock model service and returned a generated response.

### 6.3 PostgreSQL Pod Recovery

The running PostgreSQL pod was deleted.

Kubernetes created a replacement pod, which successfully became ready.

The previously stored experiment and request measurements remained available after recovery.

This demonstrated the persistence of database data through pod replacement using the configured PersistentVolumeClaim.

### 6.4 API Horizontal Scaling

The API Deployment was temporarily scaled from one replica to two replicas.

Both API pods reached the ready state.

A generation request was successfully processed while two replicas were running.

One API pod was then deleted. The remaining pod continued operating, and Kubernetes created a replacement for the deleted pod.

The frontend health endpoint and generation functionality were verified after recovery.

The API Deployment was subsequently restored to one replica.

This test demonstrated manual horizontal scaling and Kubernetes pod replacement. It did not constitute an automated Horizontal Pod Autoscaler test.

### 6.5 Deployment Update and Rolling Update

The API container port metadata was corrected from `5432` to `3000` in the Kubernetes Deployment manifest.

The updated manifest was applied using:

`kubectl apply -f k8s/api-deployment.yaml`

Kubernetes created a new ReplicaSet and replaced the previous API pod.

The updated Deployment was verified with:

`kubectl describe deployment api -n ai-resilience`

The API Deployment returned to one available replica, with the container port correctly declared as `3000/TCP`.

## 7. Final Deployment Verification

The final infrastructure verification was performed using:

`kubectl get deployments,pods,services,pvc -n ai-resilience`

The observed deployment status was:

| Component | Ready replicas | Status |
|---|---:|---|
| API | 1/1 | Running |
| Frontend | 1/1 | Running |
| Mock model service | 1/1 | Running |
| PostgreSQL | 1/1 | Running |

All four application pods reported `Running`, with zero restarts at the time of the final verification.

The PostgreSQL PersistentVolumeClaim was `Bound`, with a capacity of 2 GiB.

All four Kubernetes Services were available with their expected internal ports.

The frontend was accessed through a local port-forward, and application generation and experiment execution were successfully tested through the frontend.

## 8. Limitations and Research Relevance

The Kubernetes tests evaluate infrastructure deployment and recovery behaviour in a local Docker Desktop Kubernetes environment.

The tests demonstrate pod replacement, manual horizontal scaling, persistent database storage and application communication.

However, these results should be distinguished from the primary research experiments.

The main research objective evaluates lightweight resilience strategies within an AI-powered web API under controlled model-service failures. The primary experimental measurements concern application-level behaviour, including success and error rates, response times, retry behaviour, circuit-breaker transitions and recovery.

Kubernetes pod replacement tests provide supplementary infrastructure-level evidence. They do not independently establish the effectiveness of the API's timeout, retry or circuit-breaker strategies.

The deployment also uses a simulated model service rather than a production AI model. The results therefore represent behaviour under controlled experimental conditions rather than production-scale AI infrastructure.

## 9. Related Documentation

- [System Architecture](architecture.md)
- [API Documentation](api-documentation.md)
- [Resilience Strategies](resilience-strategies.md)
- [Experimental Protocol](experiment-protocol.md)