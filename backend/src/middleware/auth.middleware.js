import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import User from "../models/user.model.js";

/**
 * Extract JWT from HttpOnly cookie or Authorization Bearer header.
 */
function extractAuthToken(req) {
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
    return req.headers.authorization.split(" ")[1];
  }
  return null;
}

/**
 * Authentication Middleware
 * Checks for JWT in HttpOnly cookie or Authorization Bearer header.
 * Verifies token and attaches user document to req.user.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractAuthToken(req);

  if (!token) {
    throw new ApiError(401, "Not authenticated. Please log in to gain access.");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      throw new ApiError(
        401,
        "The user belonging to this token no longer exists."
      );
    }

    req.user = currentUser;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      throw new ApiError(401, "Invalid authentication token. Please log in again.");
    }
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Your authentication token has expired. Please log in again.");
    }
    throw error;
  }
});

/**
 * Optional Authentication Middleware
 * Attaches req.user when a valid JWT is present, or leaves req.user = null for guests.
 */
export const optionalAuthenticate = async (req, res, next) => {
  const token = extractAuthToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = (await User.findById(decoded.id)) || null;
  } catch {
    req.user = null;
  }
  return next();
};

/**
 * Authorization Middleware (Role-Based Access Control)
 * Restricts access to specific user roles (e.g., 'seller', 'admin')
 */
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access forbidden: Role '${req.user?.role || "anonymous"}' is not authorized to access this resource`
        )
      );
    }
    next();
  };
};

/**
 * Rate limiter for Auth routes to prevent brute-force attacks
 * In development, rate limiting is skipped completely so localhost testing is never blocked.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "production" ? 20 : 1000,
  skip: () => process.env.NODE_ENV !== "production",
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  message: {
    success: false,
    statusCode: 429,
    message: "Too many attempts from this IP. Please try again after 15 minutes.",
  },
});
