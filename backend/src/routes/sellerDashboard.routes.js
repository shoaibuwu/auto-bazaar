import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getSellerDashboard } from "../controllers/sellerDashboard.controller.js";

const router = Router();

router.get("/", authenticate, getSellerDashboard);

export default router;

