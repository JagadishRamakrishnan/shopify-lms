import express from "express";
import { getDashboardStats, getRecentEnrollments } from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/stats", getDashboardStats);
router.get("/recent-enrollments", getRecentEnrollments);

export default router;
