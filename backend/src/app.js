const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const env = require("./config/env");
const authRoutes = require("./auth/auth.routes");
const adminRoutes = require("./admin/admin.routes");
const adminUserRoutes = require("./admin/admin.user.routes");
const reportRoutes = require("./reports/report.routes");
const matchingRoutes = require("./matching/matching.routes");
const categoryRoutes = require("./categories/category.routes");
const locationRoutes = require("./locations/location.routes");
const notificationRoutes = require("./notifications/notification.routes");
const app = express();

// ========================================
// SECURITY

// ========================================

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const clientUrls = (env.clientUrl || "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

const allowedOrigins = [
  ...clientUrls,
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "http://localhost:19006",
];

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  // Support Cloudflare Pages preview and production subdomains (*.pages.dev)
  if (/^https:\/\/[a-zA-Z0-9-]+\.pages\.dev$/.test(origin)) return true;
  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (e.g. curl, Postman, mobile apps)
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin '${origin}' is not allowed`));
      }
    },
    credentials: true,
  })
);

// ========================================
// BODY PARSING
// ========================================

app.use(
  express.json({
    limit: "2mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "2mb",
  })
);

app.use(cookieParser());

// ========================================
// STATIC FILES
// ========================================
const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ========================================
// RATE LIMITING
// ========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// ========================================
// HEALTH
// ========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Campus Search AI API",
    version: "1.0.0",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy",
    service: "campus-search-ai-backend",
    timestamp: new Date().toISOString(),
  });
});

// ========================================
// AUTH ROUTES
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/notifications", notificationRoutes);
// ========================================
// 404
// ========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ========================================
// ERROR HANDLER
// ========================================

app.use((error, req, res, next) => {
  console.error("Unhandled error:", error);

  const statusCode = error.statusCode || 500;
  const isProd = env.nodeEnv === "production";
  const message = isProd && statusCode === 500
    ? "Internal server error"
    : error.message;

  res.status(statusCode).json({
    success: false,
    message,
  });
});

module.exports = app;