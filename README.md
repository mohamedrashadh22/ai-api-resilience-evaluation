# AI API Resilience Evaluation

### An Empirical Evaluation of Lightweight Resilience Strategies for AI-Powered Web APIs Under Controlled Model-Service Failures

AI-powered applications increasingly depend on external model services to deliver intelligent functionality. However, these dependencies introduce reliability challenges, including service timeouts, temporary unavailability, and unpredictable response delays.

**AI API Resilience Evaluation** is an empirical research project that investigates how lightweight resilience strategies can improve the reliability of AI-powered web APIs under controlled model-service failures.

The project implements a research prototype and evaluates strategies such as timeout handling, retries, circuit breakers, and fallback mechanisms through controlled experiments. Their effectiveness is assessed using reliability and performance metrics, including request success rate, error rate, response time, and recovery behaviour.

The objective is to identify the strengths, limitations, and trade-offs of different resilience strategies and provide evidence-based insights into building more reliable AI-powered web applications.

---

## Project Information

| Attribute | Details |
|---|---|
| Project Type | Individual Final Year Project |
| Research Area | AI Engineering, Backend Engineering, Resilience Engineering |
| Degree Programme | BEng (Hons) Software Engineering (Top-Up) |
| Institution | London Metropolitan University |
| Primary Language | JavaScript |
| Backend Framework | Node.js + Express |
| Frontend Framework | React |
| Database | PostgreSQL |
| Containerisation | Docker |
| Container Orchestration | Kubernetes |
| Research Approach | Controlled Experimental Evaluation |

## Key Features

### 1. Resilience Strategies

The API implements lightweight resilience mechanisms to handle failures in an external model-service dependency.

- **Timeout Handling:** Prevents API requests from waiting indefinitely for model-service responses.
- **Bounded Retries:** Automatically retries eligible failed requests within a configurable retry limit.
- **Circuit Breaker:** Monitors repeated failures and temporarily prevents requests from reaching an unhealthy model service.
- **Fallback Mechanism:** Provides an alternative response when the model service cannot successfully fulfil a request.

### 2. Controlled Model-Service Failure Simulation

A separate mock model service simulates different response conditions without requiring an actual AI model.

Supported simulation modes include:

- Normal responses
- Delayed responses
- Service errors
- Transient failures

This allows controlled and repeatable experiments under different model-service conditions.

### 3. Experimental Evaluation

The research prototype provides an experimental environment for evaluating resilience strategies.

Experiments collect and analyse measurements such as:

- Request success rate
- Request error rate
- Average response time
- Retry attempts
- Circuit-breaker state transitions
- Recovery behaviour

Experiment results and individual request measurements are stored in PostgreSQL for subsequent analysis.

### 4. Interactive Research Dashboard

A React-based dashboard provides an interface for:

- Testing API behaviour under different failure conditions.
- Configuring resilience settings.
- Running controlled experiments.
- Comparing experimental scenarios.
- Visualising performance and reliability metrics.
- Reviewing experiment history and individual request measurements.

### 5. Containerisation and Deployment

The application is containerised using Docker and can be run through Docker Compose.

The project also includes a Kubernetes deployment environment using Docker Desktop Kubernetes.

Infrastructure capabilities include:

- Separate containers for the frontend, API and mock model service.
- PostgreSQL container with persistent storage.
- Public Docker images hosted on GitHub Container Registry (GHCR).
- Kubernetes Deployments and internal Services.
- Readiness and liveness probes.
- CPU and memory resource requests and limits.
- Persistent database storage through a PersistentVolumeClaim.
- Manual API horizontal scaling and pod recovery.

## System Architecture

The application consists of four main components:

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React + Vite | Dashboard and experimental visualisation |
| API | Node.js + Express | Request processing and resilience strategies |
| Mock Model Service | Node.js + Express | Controlled model-service response and failure simulation |
| Database | PostgreSQL | Experiment and request measurement persistence |

### Request Flow

```text
                 User
                  |
                  v
           React Dashboard
                  |
                  v
             Express API
                  |
          Resilience Layer
       (Timeout / Retry /
        Circuit Breaker /
           Fallback)
                  |
                  v
        Mock Model Service
                  |
                  v
          Simulated Response

             Express API
                  |
                  v
              PostgreSQL
```

## Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | JavaScript |
| Backend | Node.js, Express |
| Frontend | React, Vite |
| Database | PostgreSQL |
| Database Client | node-postgres (`pg`) |
| API Testing | Supertest |
| Frontend Visualisation | Recharts |
| Containerisation | Docker |
| Multi-container Environment | Docker Compose |
| Container Orchestration | Kubernetes |
| Web Server / Reverse Proxy | Nginx |
| Container Registry | GitHub Container Registry |
| Version Control | Git, GitHub |

## Project Structure

```text
ai-api-resilience-evaluation/
│
├── api/
│   ├── src/
│   └── tests/
│
├── client/
│
├── mock-model-service/
│
├── docs/
│
├── experiments/
│
├── results/
│
├── k8s/
│
├── docker-compose.yml
├── package.json
└── package-lock.json
```

## Running the Project

The project supports local development and containerised execution.

### Local Development

The application uses npm workspaces to manage its API, frontend and mock model service.

Install dependencies from the repository root:

```bash
npm install
```

Start the API:

```bash
npm run dev
```

Start the mock model service:

```bash
npm run dev:mock
```

Start the frontend:

```bash
npm run dev:client
```

**Note:** PostgreSQL must be running and the required environment variables must be configured before starting the API.

### Docker Compose

Docker Compose can be used to run the application components together.

```bash
docker compose up --build
```

The frontend is available at:

```text
http://localhost
```

The API health endpoint is available at:

```text
http://localhost:3000/health
```

### Kubernetes

Kubernetes manifests are provided in the `k8s/` directory.

The deployment uses the following resources:

- API Deployment and Service
- Frontend Deployment and Service
- Mock model service Deployment and Service
- PostgreSQL Deployment and Service
- PostgreSQL PersistentVolumeClaim
- Kubernetes Secret for database credentials
- Frontend Nginx ConfigMap

The application was deployed and tested using Docker Desktop Kubernetes.

## Testing and Evaluation

The project includes automated backend tests and controlled infrastructure tests.

### Application-Level Testing

Backend tests cover the implemented API functionality, including configuration, circuit-breaker behaviour and experiment execution.

The research experiments evaluate application-level resilience under controlled model-service failures.

### Infrastructure-Level Testing

The Kubernetes deployment was tested for:

- API pod replacement and recovery.
- Mock model service pod replacement and recovery.
- PostgreSQL pod replacement and data persistence.
- Manual API horizontal scaling.
- API pod failure while multiple replicas were running.
- Kubernetes rolling Deployment updates.
- Health-check and service communication.
- Resource request and limit configuration.

These infrastructure tests provide supplementary evidence of deployment and recovery behaviour. They are distinct from the primary experimental evaluation of API-level resilience strategies.

## Documentation

Additional technical documentation is available in the `docs/` directory.

| Document | Description |
|---|---|
| [System Architecture](docs/architecture.md) | Application components and system architecture |
| [API Documentation](docs/api-documentation.md) | API endpoints and request behaviour |
| [Resilience Strategies](docs/resilience-strategies.md) | Timeout, retry and circuit-breaker implementation |
| [Experimental Protocol](docs/experiment-protocol.md) | Research methodology and experimental procedures |
| [Deployment and Kubernetes Testing](docs/deployment-and-kubernetes-testing.md) | Docker, Kubernetes deployment and infrastructure testing |

## Research Scope and Limitations

This project uses a simulated model service to provide controlled and repeatable failure conditions.

The prototype focuses on evaluating lightweight resilience strategies at the API integration layer rather than training or deploying a production AI model.

The Kubernetes environment provides supplementary infrastructure-level deployment and recovery testing. It does not represent a production-scale distributed environment.

The research findings should therefore be interpreted within the scope of the controlled experimental environment.

## Project Status

The research prototype has been implemented with its core application components, PostgreSQL persistence, Docker containerisation and Kubernetes deployment.

The project is progressing towards comprehensive backend quality review, final experimental evaluation and research analysis.

---

**Developed as an individual Final Year Project**

BEng (Hons) Software Engineering (Top-Up)  
London Metropolitan University