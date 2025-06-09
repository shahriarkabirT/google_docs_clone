import express from "express";
import { getProfile, login, logout, register } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/register", upload.single("avatar"), register);
router.post("/login", login);
router.get("/profile", protect, getProfile);
router.post("/logout", logout);

export default router;
