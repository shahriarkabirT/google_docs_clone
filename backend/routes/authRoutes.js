import express from "express";
import jwt from "jsonwebtoken";
import passport from "passport";
import { getProfile, login, logout, register } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/register", upload.single("avatar"), register);
router.post("/login", login);
router.get("/profile", protect, getProfile);
router.post("/logout", logout);

// Google OAuth
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (req, res) => {
    // On success, issue JWT and redirect to frontend with token
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    // Redirect to frontend with token as query param
    res.redirect(`${process.env.FRONTEND_URL}/login?token=${token}`);
  }
);

export default router;
