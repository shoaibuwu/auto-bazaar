import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import healthRouter from "./routes/health.routes.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import carRouter from "./routes/car.routes.js";
import adminRouter from "./routes/admin.routes.js";
import favoriteRouter from "./routes/favorite.routes.js";
import inquiryRouter from "./routes/inquiry.routes.js";
import inspectionRouter from "./routes/inspection.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import buyerDashboardRouter from "./routes/buyerDashboard.routes.js";
import sellerDashboardRouter from "./routes/sellerDashboard.routes.js";
import aiAdvisorRouter from "./routes/aiAdvisor.routes.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security HTTP headers (allow cross-origin for uploaded images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS configuration
const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
  "http://localhost:3000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (like mobile apps or curl requests)
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(null, true); // Permissive during early dev, tighten before production
      }
    },
    credentials: true,
  })
);

// Logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Request parsers
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

// Serve uploaded car images statically
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// Base API Routes
app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "🚗 Welcome to AutoBazaar API! Backend & Database are connected and running.",
    healthCheck: "/api/v1/health",
    version: "1.0.0",
  });
});

app.use("/api/v1", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/cars", carRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/favorites", favoriteRouter);
app.use("/api/v1/inquiries", inquiryRouter);
app.use("/api/v1/inspections", inspectionRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/buyer-dashboard", buyerDashboardRouter);
app.use("/api/v1/seller-dashboard", sellerDashboardRouter);
app.use("/api/v1/ai", aiAdvisorRouter);

// Catch-all 404 handler
app.use(notFound);

// Central error handler
app.use(errorHandler);

export default app;
