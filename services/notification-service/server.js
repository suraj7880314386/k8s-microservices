const express = require("express");
const promClient = require("prom-client");

const app = express();
const PORT = process.env.PORT || 3003;

promClient.collectDefaultMetrics({ prefix: "notif_svc_" });
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

const notificationCounter = new promClient.Counter({
  name: "notif_svc_notifications_total",
  help: "Total notifications sent",
  labelNames: ["type", "channel"],
});

app.use(express.json());

// In-memory notification log
const notifications = [];

app.get("/health", (req, res) => res.json({ status: "healthy", service: "notification-service" }));

// List notifications
app.get("/", (req, res) => {
  const { type, limit = 50 } = req.query;
  let result = [...notifications];
  if (type) result = result.filter((n) => n.type === type);
  res.json({ notifications: result.slice(-Number(limit)), count: result.length });
});

// Create notification
app.post("/", (req, res) => {
  const { type, orderId, userId, message } = req.body;

  const notification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: type || "general",
    orderId,
    userId,
    message: message || `Notification for ${type}: order ${orderId}`,
    channel: "in-app",
    status: "sent",
    createdAt: new Date().toISOString(),
  };

  notifications.push(notification);
  notificationCounter.labels(notification.type, notification.channel).inc();

  // Keep max 1000 notifications in memory
  if (notifications.length > 1000) notifications.splice(0, notifications.length - 1000);

  console.log(`[NOTIFICATION] ${notification.type}: ${notification.message}`);
  res.status(201).json(notification);
});

app.listen(PORT, () => console.log(`Notification Service on port ${PORT}`));
