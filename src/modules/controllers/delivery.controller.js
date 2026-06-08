//changed
import * as deliveryService from "../services/delivery.service.js";

export const createDelivery = async (req, res) => {
	try {
		const { delivery, deliveryLink } = await deliveryService.createDelivery(req.body, req.user?.email);
		res.status(201).json({ trackingCode: delivery.trackingCode, deliveryLink });
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const cancelDelivery = async (req, res) => {
	try {
		const delivery = await deliveryService.cancelDelivery(req.params.id, req.user?.email);
		res.status(200).json(delivery);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const acceptDelivery = async (req, res) => {
	try {
		const delivery = await deliveryService.acceptDelivery(req.body?.trackingCode, req.user?.id);
		res.status(200).json(delivery);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const acceptDeliveryByDriver = async (req, res) => {
	try {
		const delivery = await deliveryService.acceptDeliveryByDriver(req.body?.trackingCode, req.user?.id);
		res.status(200).json(delivery);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const getPosition = async (req, res) => {
	try {
		const position = await deliveryService.getPosition(req.user?.id);
		res.status(200).json(position);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const updatePosition = async (req, res) => {
	try {
		const position = await deliveryService.updatePosition(req.user?.id, req.body);
		res.status(200).json(position);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const getNearbyDeliveries = async (req, res) => {
	try {
		const deliveries = await deliveryService.getNearbyDeliveries(req.user?.email);
		res.status(200).json(deliveries);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const getDeliveryHistoryForUser = async (req, res) => {
	const role = req.query?.role;
	try {		const deliveries = await deliveryService.getDeliveryHistoryForUser(req.user?.email, role);
		res.status(200).json(deliveries);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const get_postition = getPosition;
export const update_postition = updatePosition;

export const updateClientLocation = async (req, res) => {
	try {
		const clientLocation = await deliveryService.updateClientLocation(req.params.id, req.user?.sub, req.body);
		res.status(200).json(clientLocation);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const updateClientLocationUnauthorized = async (req, res) => {
	try {
		const clientLocation = await deliveryService.updateClientLocationUnauthorized(req.params.id, req.body);
		res.status(200).json(clientLocation);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const getDeliveryByTrackingId = async (req, res) => {
	try {
		const delivery = await deliveryService.getDeliveryByTrackingId(req.params?.trackingId);
		res.status(200).json(delivery);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const checkCurrentLocationByTrackingId = async (req, res) => {
	try {
		const result = await deliveryService.checkCurrentLocationByTrackingId(req.params?.trackingId);
		res.status(200).json(result);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const checkCurrentLocationByDeliveryId = async (req, res) => {
	try {
		const result = await deliveryService.checkCurrentLocationByDeliveryId(req.params?.id);
		res.status(200).json(result);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const updateDelivery = async (req, res) => {
	try {
		const delivery = await deliveryService.updateDelivery(req.params?.trackingId, req.user?.sub, req.body);
		res.status(200).json(delivery);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

export const getDeliveryById = async (id) => {
	const delivery = await deliveryService.getDeliveryById(id);
	return delivery;
};