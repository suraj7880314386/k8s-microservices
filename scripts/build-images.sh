#!/bin/bash
# Build all microservice Docker images

set -e

echo "========================================="
echo "  Building Microservice Docker Images"
echo "========================================="

# Use Minikube's Docker daemon if available
if command -v minikube &> /dev/null; then
    echo "Using Minikube Docker daemon..."
    eval $(minikube docker-env)
fi

SERVICES=("api-gateway" "user-service" "order-service" "notification-service")

for service in "${SERVICES[@]}"; do
    echo ""
    echo "Building: microservices/$service:latest"
    docker build -t "microservices/$service:latest" "./services/$service"
    echo "✅ $service built"
done

echo ""
echo "========================================="
echo "  All images built successfully!"
echo "========================================="
docker images | grep "microservices/"
