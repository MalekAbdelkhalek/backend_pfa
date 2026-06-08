// changed
import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import {
  getDrivers,
  getSenders,
  getClients,
  getAdmins,
  addUser,
  updateUser,
  deleteUser,
  verifyDriver,
  verifySender,
  getAllDeliveries,
  deleteDelivery
} from "../controllers/admin.controller.js";

const router = express.Router();

/* ALL ROUTES REQUIRE ADMIN */
router.use(authMiddleware, requireRole("admin"));

router.get("/drivers", getDrivers);
router.get("/senders", getSenders);
router.get("/clients", getClients);
router.get("/admins", getAdmins);

router.post("/users", addUser);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.patch("/verify-driver/:id", verifyDriver);
router.patch("/verify-sender/:id", verifySender);

router.get("/deliveries", getAllDeliveries);
router.delete("/deliveries/:id", deleteDelivery);

export default router;