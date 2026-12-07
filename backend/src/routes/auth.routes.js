import { Router } from "express";
import {
  register,
  login,
  logout,
  getMe,
  getSession,
} from "../controllers/auth.controller.js";
import validate from "../middleware/validate.js";
import {
  registerSchema,
  loginSchema,
} from "../validations/auth.validation.js";
import {
  authenticate,
  optionalAuthenticate,
  authLimiter,
} from "../middleware/auth.middleware.js";

const router = Router();

// Public routes (protected by rate limiting and input validation)
router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/logout", logout);
router.get("/session", optionalAuthenticate, getSession);

// Protected routes (requires valid JWT token)
router.get("/me", authenticate, getMe);

export default router;
