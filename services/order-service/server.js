const express = require("express");
const mongoose = require("mongoose");
const promClient = require("prom-client");

const app = express();
const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongodb:27017/orders_db";

promClient.collectDefaultMetrics({ prefix: "order_svc_" });
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

const orderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  items: [{ name: String, quantity: Number, price: Number }],
  totalAmount: { type: Number, required: true },
  status: { type: String, default: "pending", enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Order = mongoose.model("Order", orderSchema);
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "healthy", service: "order-service" }));

app.get("/", async (req, res) => {
  try {
    const { status, userId, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (userId) filter.userId = userId;
    const orders = await Order.find(filter).limit(Number(limit)).sort({ createdAt: -1 });
    res.json({ orders, count: orders.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/", async (req, res) => {
  try {
    const { userId, items } = req.body;
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = new Order({ userId, items, totalAmount });
    await order.save();

    // Notify notification service (fire-and-forget)
    try {
      const fetch = (await import("node-fetch")).default;
      const NOTIF_URL = process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:3003";
      fetch(`${NOTIF_URL}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "order_created", orderId: order._id, userId }),
      }).catch(() => {});
    } catch (_) {}

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch("/:id/status", async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/:id", async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json({ message: "Order deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`Order Service on port ${PORT}`));
  })
  .catch((err) => { console.error("MongoDB failed:", err.message); process.exit(1); });
