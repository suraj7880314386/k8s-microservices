# Kubernetes Microservices Deployment Platform

A production-grade multi-service application deployed on a **Kubernetes cluster** with custom Deployments, Services, ConfigMaps, Secrets, Ingress controllers, and **Helm charts** for templated releases. Includes **Prometheus + Grafana** monitoring with dashboards, alerts, and **Horizontal Pod Autoscaler (HPA)** for auto-scaling.

## Architecture

```
                        ┌──────────────────────┐
                        │   Ingress Controller  │
                        │   (NGINX / Traefik)   │
                        └──────────┬───────────┘
                                   │
                    ┌──────────────▼──────────────┐
                    │       API Gateway           │
                    │    (Express.js :3000)        │
                    │   Routes + Auth + Rate Limit │
                    └──┬──────────┬───────────┬───┘
                       │          │           │
              ┌────────▼──┐ ┌────▼─────┐ ┌───▼────────────┐
              │   User    │ │  Order   │ │  Notification  │
              │  Service  │ │ Service  │ │    Service     │
              │  :3001    │ │  :3002   │ │    :3003       │
              └─────┬─────┘ └────┬─────┘ └───────┬────────┘
                    │            │               │
              ┌─────▼─────┐ ┌───▼────┐          │
              │  MongoDB  │ │MongoDB │          │
              │  (Users)  │ │(Orders)│          │
              └───────────┘ └────────┘          │
                                                │
              ┌─────────────────────────────────┘
              │
    ┌─────────▼──────────┐
    │   Prometheus        │──── Alertmanager
    │   (Metrics Scrape)  │
    └─────────┬──────────┘
              │
    ┌─────────▼──────────┐
    │     Grafana         │
    │   (Dashboards)      │
    └────────────────────┘
```

## Features

- **4 Microservices**: API Gateway, User Service, Order Service, Notification Service
- **Kubernetes Manifests**: Deployments, Services, ConfigMaps, Secrets, Ingress, NetworkPolicies
- **Helm Charts**: Templated releases with environment-specific value overrides (dev/staging/prod)
- **Prometheus Monitoring**: ServiceMonitor, custom metrics, alerting rules
- **Grafana Dashboards**: Pre-configured dashboards for CPU, memory, HTTP latency, error rates
- **HPA Auto-scaling**: CPU/memory based scaling with min/max replicas
- **Resource Limits**: CPU/memory requests and limits on every pod
- **Health Checks**: Liveness and readiness probes on all services
- **Secrets Management**: Kubernetes Secrets for DB credentials and API keys

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Container Runtime | Docker |
| Orchestration | Kubernetes (Minikube/K3s/EKS) |
| Package Manager | Helm 3 |
| Services | Node.js + Express |
| Database | MongoDB |
| Monitoring | Prometheus + Grafana |
| Ingress | NGINX Ingress Controller |
| Auto-scaling | HPA (Horizontal Pod Autoscaler) |

## Quick Start

### Prerequisites
- Docker
- kubectl
- Minikube or K3s (local) / EKS/GKE (cloud)
- Helm 3

### 1. Start Local Cluster
```bash
minikube start --cpus=4 --memory=4096
minikube addons enable ingress
minikube addons enable metrics-server
```

### 2. Build Docker Images
```bash
./scripts/build-images.sh
```

### 3. Deploy with Helm
```bash
# Install
helm install microservices ./helm/microservices -f helm/microservices/values-dev.yaml

# Or deploy raw manifests
kubectl apply -f k8s/base/
kubectl apply -f k8s/monitoring/
kubectl apply -f k8s/ingress/
```

### 4. Setup Monitoring
```bash
./scripts/setup-monitoring.sh
```

### 5. Access
```bash
# Add to /etc/hosts
echo "$(minikube ip) microservices.local" | sudo tee -a /etc/hosts

# App:        http://microservices.local
# Grafana:    http://microservices.local/grafana
# Prometheus: http://microservices.local/prometheus
```

## Project Structure

```
k8s-microservices/
├── services/
│   ├── api-gateway/          # Express.js API gateway
│   ├── user-service/         # User CRUD microservice
│   ├── order-service/        # Order management microservice
│   └── notification-service/ # Notification microservice
├── k8s/
│   ├── base/                 # Core K8s manifests
│   │   ├── namespace.yaml
│   │   ├── configmap.yaml
│   │   ├── secrets.yaml
│   │   ├── api-gateway.yaml
│   │   ├── user-service.yaml
│   │   ├── order-service.yaml
│   │   ├── notification-service.yaml
│   │   ├── mongodb.yaml
│   │   └── hpa.yaml
│   ├── monitoring/
│   │   ├── prometheus.yaml
│   │   ├── grafana.yaml
│   │   ├── alerting-rules.yaml
│   │   └── service-monitor.yaml
│   └── ingress/
│       └── ingress.yaml
├── helm/
│   └── microservices/
│       ├── Chart.yaml
│       ├── values.yaml        # Default values
│       ├── values-dev.yaml    # Dev overrides
│       ├── values-prod.yaml   # Prod overrides
│       └── templates/         # Helm templates
├── scripts/
│   ├── build-images.sh
│   ├── setup-monitoring.sh
│   └── deploy.sh
└── README.md
```

## API Endpoints

| Service | Endpoint | Description |
|---------|----------|-------------|
| Gateway | `GET /health` | Health check |
| Gateway | `GET /api/users` | List users |
| Gateway | `POST /api/users` | Create user |
| Gateway | `GET /api/orders` | List orders |
| Gateway | `POST /api/orders` | Create order |
| Gateway | `GET /metrics` | Prometheus metrics |

## Helm Usage

```bash
# Install with dev values
helm install ms ./helm/microservices -f helm/microservices/values-dev.yaml -n microservices

# Upgrade
helm upgrade ms ./helm/microservices -f helm/microservices/values-prod.yaml

# Rollback
helm rollback ms 1

# Uninstall
helm uninstall ms -n microservices
```

## License

MIT
