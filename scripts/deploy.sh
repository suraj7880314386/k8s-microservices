#!/bin/bash
# Deploy microservices to Kubernetes

set -e

ENV=${1:-dev}
echo "========================================="
echo "  Deploying Microservices (env: $ENV)"
echo "========================================="

# Method 1: Using Helm
if command -v helm &> /dev/null; then
    echo "Deploying with Helm..."

    helm upgrade --install microservices ./helm/microservices \
        -f "helm/microservices/values-${ENV}.yaml" \
        -n microservices \
        --create-namespace \
        --wait \
        --timeout 5m

    echo "✅ Helm deployment complete"

# Method 2: Using raw manifests
else
    echo "Helm not found. Deploying with kubectl..."

    kubectl apply -f k8s/base/namespace.yaml
    kubectl apply -f k8s/base/mongodb.yaml
    sleep 10
    kubectl apply -f k8s/base/api-gateway.yaml
    kubectl apply -f k8s/base/user-service.yaml
    kubectl apply -f k8s/base/order-service.yaml
    kubectl apply -f k8s/base/notification-service.yaml
    kubectl apply -f k8s/base/hpa.yaml
    kubectl apply -f k8s/monitoring/
    kubectl apply -f k8s/ingress/

    echo "✅ kubectl deployment complete"
fi

echo ""
echo "========================================="
echo "  Deployment Status"
echo "========================================="
kubectl get pods -n microservices
echo ""
kubectl get svc -n microservices
echo ""
kubectl get hpa -n microservices
