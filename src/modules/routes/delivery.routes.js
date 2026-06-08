import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import {
	createDelivery,
	cancelDelivery,
	acceptDelivery,
	acceptDeliveryByDriver,
	getPosition,
	updatePosition,
	getNearbyDeliveries,
	getDeliveryHistoryForUser,
	updateClientLocation,
	updateClientLocationUnauthorized,
	getDeliveryByTrackingId,
	checkCurrentLocationByTrackingId,
	checkCurrentLocationByDeliveryId,
	updateDelivery,
} from "../controllers/delivery.controller.js";

const router = express.Router();
//used for the client in order to create a delivery
router.post("/", authMiddleware, createDelivery);
//gets the current position of the driver
router.get("/position", authMiddleware, getPosition);
//updates the current position of the driver
router.put("/position", authMiddleware, updatePosition);
//used for the delivery guy in order to see the deliveries around him (10km for now)
router.get("/nearby", authMiddleware, getNearbyDeliveries);
//get delivery history for the authenticated user
router.get("/history", authMiddleware, getDeliveryHistoryForUser);
//updates the delivery 
router.put("/tracking/:trackingId", updateDelivery);
//updates the client location
router.put("/:id/client-location", authMiddleware, updateClientLocation);
//updates the client location without authentication (for public use)
router.put("/:id/client-location/unauthorized", updateClientLocationUnauthorized);
//accepts the delivery
router.patch("/accept", authMiddleware, acceptDelivery);
//accepts and assigns the delivery to the authenticated driver
router.patch("/driver/accept", authMiddleware, requireRole("driver"), acceptDeliveryByDriver);
//cancels the delivery
router.patch("/:id/cancel", authMiddleware, cancelDelivery);
//checks if the current location is the same as the delivery location
router.get("/:id/current-location/check", authMiddleware, checkCurrentLocationByDeliveryId);
//checks if the current location is the same as the delivery location
router.get("/tracking/:trackingId/current-location/check", authMiddleware, checkCurrentLocationByTrackingId);
//the tracking code not the id 
router.get("/tracking/:trackingId", getDeliveryByTrackingId); //changed from authMiddleware to public route



export default router;
