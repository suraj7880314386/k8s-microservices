#!/bin/bash
# Setup Prometheus + Grafana monitoring stack

set -e

echo "========================================="
echo "  Setting up Monitoring Stack"
echo "========================================="

# Apply monitoring manifests
kubectl apply -f k8s/monitoring/alerting-rules.yaml
kubectl apply -f k8s/monitoring/prometheus.yaml
kubectl apply -f k8s/monitoring/grafana.yaml

echo "Waiting for pods..."
kubectl wait --for=condition=ready pod -l app=prometheus -n microservices --timeout=120s
kubectl wait --for=condition=ready pod -l app=grafana -n microservices --timeout=120s

echo ""
echo "========================================="
echo "  Monitoring Stack Ready!"
echo "========================================="
echo "  Prometheus: kubectl port-forward svc/prometheus 9090:9090 -n microservices"
echo "  Grafana:    kubectl port-forward svc/grafana 3001:3000 -n microservices"
echo "  Grafana credentials: admin / admin"
echo "========================================="
