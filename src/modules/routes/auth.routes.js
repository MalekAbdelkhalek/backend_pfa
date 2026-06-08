import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import authController from "../controllers/auth.controller.js";
import upload from "../middlewares/upload.js";

const router = express.Router(); 

router.post(
  "/signup/request",
  upload.fields([
    { name: "profilePicture", maxCount: 1 },
    { name: "identityDocument", maxCount: 1 }
  ]),
  authController.signupRequest
);
router.post("/signup/verify", authController.signupVerify);
router.post("/login", authController.login);
router.post("/refresh", authController.refreshToken);
router.post("/logout", authController.logout);


router.get("/test", authMiddleware, (req, res) => {
  res.json({
    message: "You are authenticated",
    user: req.user
  });
});

export default router; 
