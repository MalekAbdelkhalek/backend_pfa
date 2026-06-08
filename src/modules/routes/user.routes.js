import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload from "../middlewares/upload.js";
import {
  getCurrentUser,
  getUserById,
  updateCurrentUser,
  deleteCurrentUser,
  getUserDeliveries,
} from "../controllers/user.controller.js";

const router = express.Router();
// api/users/user 
router.get("/user", authMiddleware, getCurrentUser);
router.get("/user/deliveries", authMiddleware, getUserDeliveries);
router.get("/user/:id", authMiddleware, getUserById);
router.put("/user", authMiddleware,
  upload.fields([
      { name: "profilePicture", maxCount: 1 },
      { name: "identityDocument", maxCount: 1 },
      { name: "vehiclePicture", maxCount: 1 },
    ]), updateCurrentUser);
router.delete("/user", authMiddleware, deleteCurrentUser);

export default router;