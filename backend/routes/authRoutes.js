import express from "express";
import rateLimit from "express-rate-limit";
import {
  signup,
  login,
  logout,
  getCurrentUser,
  updateProfile,
  changePassword,
  deleteAccount,
} from "../controllers/authController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts, please try again later.",
  },
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/logout", logout);

router.get("/me", protect, getCurrentUser);

router.put("/profile", protect, updateProfile);

router.put("/change-password", protect, changePassword);

router.delete("/delete-account", protect, deleteAccount);

export default router;