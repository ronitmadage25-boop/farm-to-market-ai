import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import http from "http";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "./auth";
import authRoutes from "./routes/auth";
import cropRoutes from "./routes/crops";
import orderRoutes from "./routes/orders";
import chatRoutes from "./routes/chat";
import paymentRoutes from "./routes/payments";
import adminRoutes from "./routes/admin";
import analyticsRoutes from "./routes/analytics";
import notificationRoutes from "./routes/notifications";
import marketPricesRoutes from "./routes/market-prices";
import aiRoutes from "./routes/ai";
import { setupVite, serveStatic } from "./vite-dev";
import { attachWebSocketServer } from "./websocket";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// ─── API Routes ──────────────────────────────────────────────────────────────

app.use("/api/auth", authRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin/analytics", analyticsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/market-prices", marketPricesRoutes);
app.use("/api/ai", aiRoutes);

// Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

async function startServer() {
  // Wrap Express in a raw HTTP server so WebSocket can share the same port
  const httpServer = http.createServer(app);

  // Attach WebSocket server to the same HTTP server
  attachWebSocketServer(httpServer);

  if (process.env.NODE_ENV !== "production") {
    await setupVite(app);
  } else {
    serveStatic(app);
  }

  httpServer.listen(PORT, () => {
    console.log(`🌾 Farm-to-Market server running on http://localhost:${PORT} or http://127.0.0.1:${PORT}`);
    console.log(`🔌 WebSocket server ready on ws://localhost:${PORT}`);
  });
}

startServer();

export default app;
