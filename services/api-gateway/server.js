const express = require("express");
const httpProxy = require("http-proxy-middleware");
const promClient = require("prom-client");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Prometheus Metrics ──────────────────────────────────

const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics({ prefix: "gateway_" });

const httpRequestDuration = new promClient.Histogram({
  name: "gateway_http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status"],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
});

const httpRequestTotal = new promClient.Counter({
  name: "gateway_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status"],
});

// ─── Middleware ───────────────────────────────────────────

app.use(express.json());

// Request timing
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    httpRequestDuration.labels(req.method, route, res.statusCode).observe(duration);
    httpRequestTotal.labels(req.method, route, res.statusCode).inc();
  });
  next();
});

// Simple rate limiting
const rateLimit = {};
app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  if (!rateLimit[ip]) rateLimit[ip] = [];
  rateLimit[ip] = rateLimit[ip].filter((t) => now - t < 60000);
  if (rateLimit[ip].length > 100) {
    return res.status(429).json({ error: "Rate limit exceeded" });
  }
  rateLimit[ip].push(now);
  next();
});

// ─── Service URLs (from ConfigMap/env) ───────────────────

const USER_SERVICE = process.env.USER_SERVICE_URL || "http://user-service:3001";
const ORDER_SERVICE = process.env.ORDER_SERVICE_URL || "http://order-service:3002";
const NOTIFICATION_SERVICE = process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:3003";

// ─── Routes ──────────────────────────────────────────────

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "healthy", service: "api-gateway", timestamp: new Date().toISOString() });
});

app.get("/readiness", (req, res) => {
  res.json({ ready: true });
});

// Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

// Proxy to User Service
app.use("/api/users", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const url = `${USER_SERVICE}${req.path}`;
    const response = await fetch(url, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: ["POST", "PUT", "PATCH"].includes(req.method) ? JSON.stringify(req.body) : undefined,
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "User service unavailable", detail: err.message });
  }
});

// Proxy to Order Service
app.use("/api/orders", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const url = `${ORDER_SERVICE}${req.path}`;
    const response = await fetch(url, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: ["POST", "PUT", "PATCH"].includes(req.method) ? JSON.stringify(req.body) : undefined,
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Order service unavailable", detail: err.message });
  }
});

// Proxy to Notification Service
app.use("/api/notifications", async (req, res) => {
  try {
    const fetch = (await import("node-fetch")).default;
    const url = `${NOTIFICATION_SERVICE}${req.path}`;
    const response = await fetch(url, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body: ["POST", "PUT", "PATCH"].includes(req.method) ? JSON.stringify(req.body) : undefined,
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Notification service unavailable", detail: err.message });
  }
});

// Root
app.get("/", (req, res) => {
  res.json({
    name: "Microservices API Gateway",
    version: "1.0.0",
    services: {
      users: "/api/users",
      orders: "/api/orders",
      notifications: "/api/notifications",
    },
    health: "/health",
    metrics: "/metrics",
  });
});

// ─── Start ───────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
