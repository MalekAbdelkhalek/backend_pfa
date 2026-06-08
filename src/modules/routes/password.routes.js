import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import passwordController from "../controllers/password.controller.js";
const router = express.Router(); // ✅ define router


router.post("/request", passwordController.requestReset);
router.post("/verify", passwordController.verifyResetCode);
router.post("/reset", passwordController.resetPassword);
router.post("/change", authMiddleware, passwordController.changePassword);


export default router;
