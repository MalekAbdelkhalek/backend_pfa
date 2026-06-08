//changed
import Delivery from "../models/Delivery.js";
import User from "../models/User.js";

const generateTrackingCode = () => {
	const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
	const timePart = Date.now().toString().slice(-6);
	return `DLV-${timePart}-${randomPart}`;
};

const getUniqueTrackingCode = async () => {
	for (let attempt = 0; attempt < 5; attempt += 1) {
		const trackingCode = generateTrackingCode();
		const existing = await Delivery.findOne({ trackingCode });

		if (!existing) {
			return trackingCode;
		}
	}

	throw new Error("Failed to generate unique tracking code");
};

const normalizeAddress = (addressValue) => {
	if (!addressValue) {
		return null;
	}

	if (typeof addressValue === "string") {
		return parseSavedAddress(addressValue);
	}

	if (typeof addressValue === "object") {
		if (!addressValue.street || !addressValue.city) {
			return null;
		}

		return {
			street: addressValue.street,
			city: addressValue.city,
			state: addressValue.state,
			zipCode: addressValue.zipCode,
			country: addressValue.country,
		};
	}

	return null;
};

const getSenderPickupAddress = (sender) => {
	const pickupAddress =
		normalizeAddress(sender?.defaultPickupAddress) ??
		normalizeAddress(sender?.defaultDeliveryAddress) ??
		normalizeAddress(sender?.savedAddresses?.[0]);

	if (!pickupAddress) {
		throw new Error("Sender must fill default pickup address first");
	}

	return pickupAddress;
};

const parseSavedAddress = (savedAddress) => {
	if (!savedAddress || typeof savedAddress !== "string") {
		return null;
	}

	const parts = savedAddress
		.split(",")
		.map((part) => part.trim())
		.filter(Boolean);

	if (parts.length < 2) {
		return null;
	}

	return {
		street: parts[0],
		city: parts[1],
	};
};

const getClientDeliveryAddress = (client) => {
	if (client?.defaultDeliveryAddress?.street && client?.defaultDeliveryAddress?.city) {
		return {
			street: client.defaultDeliveryAddress.street,
			city: client.defaultDeliveryAddress.city,
			state: client.defaultDeliveryAddress.state,
			zipCode: client.defaultDeliveryAddress.zipCode,
			country: client.defaultDeliveryAddress.country,
		};
	}

	const parsedAddress = parseSavedAddress(client?.savedAddresses?.[0]);
	if (parsedAddress) {
		return parsedAddress;
	}

	throw new Error("Client must fill delivery address first");
};

const normalizeCoordinates = (location) => {
	if (!location || typeof location !== "object") {
		return null;
	}

	const lat = Number(location.lat);
	const lng = Number(location.lng);

	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		return null;
	}

	return { lat, lng };
};

const EARTH_RADIUS_KM = 6371;
const NEARBY_DELIVERIES_RADIUS_KM = 10;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const calculateDistanceInKm = (from, to) => {
	const fromLat = Number(from?.lat);
	const fromLng = Number(from?.lng);
	const toLat = Number(to?.lat);
	const toLng = Number(to?.lng);

	if (
		!Number.isFinite(fromLat) ||
		!Number.isFinite(fromLng) ||
		!Number.isFinite(toLat) ||
		!Number.isFinite(toLng)
	) {
		return null;
	}

	const deltaLat = toRadians(toLat - fromLat);
	const deltaLng = toRadians(toLng - fromLng);
	const startLat = toRadians(fromLat);
	const endLat = toRadians(toLat);

	const haversineValue =
		Math.sin(deltaLat / 2) ** 2 +
		Math.cos(startLat) * Math.cos(endLat) * Math.sin(deltaLng / 2) ** 2;

	const arc = 2 * Math.atan2(Math.sqrt(haversineValue), Math.sqrt(1 - haversineValue));
	return EARTH_RADIUS_KM * arc;
};

export const createDelivery = async (deliveryData, senderEmail) => {
	console.log("Creating delivery with data:", deliveryData, "for senderEmail:", senderEmail);
	if (!senderEmail) {
		throw new Error("Unauthorized");
	}

	const sender = await User.findOne({ email: senderEmail }).select("defaultPickupAddress defaultDeliveryAddress savedAddresses currentLocation");
	if (!sender) {
		throw new Error("Sender not found");
	}

	const pickupAddress = getSenderPickupAddress(sender);

	const packageDetails = deliveryData?.packageDetails ?? {};
	const currentLocation =
		normalizeCoordinates(deliveryData?.currentLocation) ??
		normalizeCoordinates(deliveryData) ??
		normalizeCoordinates(sender?.currentLocation) ??
		{ lat: 0, lng: 0 };
	
	const senderLocation =
		normalizeCoordinates(deliveryData?.senderLocation) ??
		normalizeCoordinates(sender?.currentLocation) ??
		{ lat: 0, lng: 0 };	

	const trackingCode = await getUniqueTrackingCode();

	const senderId = sender._id;

	const delivery = await Delivery.create({
		sender: senderId,
		pickupAddress,
		deliveryAddress: {},
		packageDetails,
		currentLocation,
		senderLocation,
		client: null,
		deliveredBy: null,
		trackingCode,
	});
	const deliveryLink = `http://localhost:3000/delivery/${trackingCode}`;

	console.log("Delivery created:", delivery);
	console.log("Delivery link:", deliveryLink);

	return { delivery, deliveryLink };
};

export const getPosition = async (userid) => {
	if (!userid) {
		throw new Error("Unauthorized");
	}

	const sender = await User.findById(userid).select("currentLocation");
	if (!sender) {
		throw new Error("Sender not found");
	}
	return {
		lat: sender?.currentLocation?.lat ?? 0,
		lng: sender?.currentLocation?.lng ?? 0,
	};
};
export const updatePosition = async (userid, location) => {
	if (!userid) {
		throw new Error("Unauthorized");
	}

	const lat = Number(location?.lat);
	const lng = Number(location?.lng);

	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		throw new Error("lat and lng are required numbers");
	}

	const sender = await User.findById(userid);
	if (!sender) {
		throw new Error("Sender not found");
	}

	sender.currentLocation = { lat, lng };
	await sender.save();

	return sender.currentLocation;
};

export const get_postition = getPosition;
export const update_postition = updatePosition;

const reverseGeocode = async (lat, lng) => {
	try {
		const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=fr`;

		const response = await fetch(url, {
			headers: {
				"User-Agent": "EyeWay-App/1.0 (your@email.com)",
			},
		});

		const data = await response.json();

		if (!data || !data.address) return null;

		const addr = data.address;

		return {
			city:
				addr.city ||
				addr.town ||
				addr.village ||
				addr.municipality ||
				addr.county ||
				null,
			postalCode: addr.postcode || null,
			country: addr.country || null,
			road: addr.road || addr.street || null,
			fullAddress: data.display_name || null,
		};
	} catch (err) {
		console.error("Reverse geocode failed:", err);
		return null;
	}
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const getNearbyDeliveries = async (driverEmail) => {
	if (!driverEmail) {
		throw new Error("Unauthorized");
	}

	const driver = await User.findOne({ email: driverEmail }).select("roles currentLocation");
	if (!driver) {
		throw new Error("Driver not found");
	}

	if (!driver.roles?.includes("driver")) {
		console.log("User roles:", driver.roles);
		throw new Error("Only drivers can access nearby deliveries");
	}

	const driverLocation = normalizeCoordinates(driver.currentLocation);
	if (!driverLocation) {
		throw new Error("Driver current location is not set");
	}

	const latitudeDelta = NEARBY_DELIVERIES_RADIUS_KM / 111;
	const longitudeDivisor = Math.cos(toRadians(driverLocation.lat));
	const longitudeDelta =
		Math.abs(longitudeDivisor) < Number.EPSILON
			? 180
			: NEARBY_DELIVERIES_RADIUS_KM / (111 * Math.abs(longitudeDivisor));

	const deliveries = await Delivery.find({
		// Only show deliveries that are not assigned to any driver yet.
		deliveredBy: null,
		"currentLocation.lat": {
			$gte: driverLocation.lat - latitudeDelta,
			$lte: driverLocation.lat + latitudeDelta,
		},
		"currentLocation.lng": {
			$gte: driverLocation.lng - longitudeDelta,
			$lte: driverLocation.lng + longitudeDelta,
		},
	})
		.select("trackingCode status currentLocation")
		.lean();

	const nearbyDeliveries = await Promise.all(
		deliveries
			.filter((delivery) => {
				const deliveryLocation = normalizeCoordinates(delivery.currentLocation);
				if (!deliveryLocation) return false;

				const distanceKm = calculateDistanceInKm(driverLocation, deliveryLocation);
				return distanceKm !== null && distanceKm <= NEARBY_DELIVERIES_RADIUS_KM;
			})
			.map(async (delivery, index) => {
				const deliveryLocation = normalizeCoordinates(delivery.currentLocation);
				const distanceKm = calculateDistanceInKm(driverLocation, deliveryLocation);

				// ⏱️ Avoid rate limit (1 request/sec recommended)
				await delay(index * 1000);

				const geo = await reverseGeocode(
					deliveryLocation.lat,
					deliveryLocation.lng
				);

				return {
					id: delivery._id,
					trackingCode: delivery.trackingCode,
					status: delivery.status,
					lat: deliveryLocation.lat,
					lng: deliveryLocation.lng,
					distanceKm: Number(distanceKm.toFixed(2)),

					// ✅ NEW DATA
					address: geo?.fullAddress || null,
					city: geo?.city || null,
					postalCode: geo?.postalCode || null,
					country: geo?.country || null,
					road: geo?.road || null,
				};
			})
	);

	return {
		radiusKm: NEARBY_DELIVERIES_RADIUS_KM,
		driverLocation,
		count: nearbyDeliveries.length,
		deliveries: nearbyDeliveries.sort(
			(a, b) => a.distanceKm - b.distanceKm
		),
	};
};

// new: get delivery hisory for current user (driver or sender)
export const getDeliveryHistoryForUser = async (userEmail, role) => {
	if (!userEmail) {
		throw new Error("Unauthorized");
	}

	const user = await User.findOne({ email: userEmail }).select("roles");
	if (!user) {
		throw new Error("User not found");
	}

	// Build query based on role
	let query = {};

	if (role === "driver") {
		// Driver → deliveries they handled
		query = { deliveredBy: user._id };
	} else if (role === "sender") {
		// Normal user → deliveries they sent OR received
		query = {
			$or: [
				{ sender: user._id },
				{ client: user._id }
			]
		};
	}

	const deliveries = await Delivery.find(query)
		.sort({ createdAt: -1 }) // newest first
		.select(
			"trackingCode status pickupAddress deliveryAddress deliveredBy sender client createdAt"
		)
		.populate("deliveredBy", "firstName lastName email")
		.populate("sender", "firstName lastName email")
		.populate("client", "firstName lastName email")
		.lean();


	return {
		count: deliveries.length,
		deliveries
	};
};



export const acceptDelivery = async (trackingCode, clientId) => {
	if (!clientId) {
		throw new Error("Unauthorized");
	}

	if (!trackingCode) {
		throw new Error("Tracking code is required");
	}

	const client = await User.findById(clientId).select("defaultDeliveryAddress savedAddresses");
	if (!client) {
		throw new Error("Client not found");
	}

	const deliveryAddress = getClientDeliveryAddress(client);

	const normalizedTrackingCode = trackingCode.trim().toUpperCase();
	const delivery = await Delivery.findOne({ trackingCode: normalizedTrackingCode });

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	if (delivery.status === "delivered") {
		throw new Error("Delivered delivery cannot be accepted");
	}

	if (delivery.status === "cancelled") {
		throw new Error("Cancelled delivery cannot be accepted");
	}

	if (delivery.client) {
		throw new Error("Delivery already accepted");
	}

	if (delivery.sender?.toString() === clientId.toString()) {
		throw new Error("Sender and receiver cannot be the same user");
	}

	delivery.client = clientId;
	delivery.deliveryAddress = deliveryAddress;
	await delivery.save();

	return delivery;
};


export const acceptDeliveryByDriver = async (trackingCode, driverId) => {
	if (!driverId) {
		throw new Error("Unauthorized");
	}

	if (!trackingCode) {
		throw new Error("Tracking code is required");
	}

	const driver = await User.findById(driverId).select("roles");
	if (!driver) {
		throw new Error("Driver not found");
	}

	if (!driver.roles?.includes("driver")) {
		throw new Error("Only drivers can accept deliveries");
	}

	const normalizedTrackingCode = trackingCode.trim().toUpperCase();
	const delivery = await Delivery.findOne({ trackingCode: normalizedTrackingCode });

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	if (delivery.status === "delivered") {
		throw new Error("Delivered delivery cannot be accepted");
	}

	if (delivery.status === "cancelled") {
		throw new Error("Cancelled delivery cannot be accepted");
	}

	if (delivery.deliveredBy) {
		throw new Error("Delivery already assigned to a driver");
	}

	delivery.deliveredBy = driverId;
	delivery.status = "heading_to_pickup";
	await delivery.save();

	return delivery;
};

export const cancelDelivery = async (deliveryId, requesterEmail) => {
	const delivery = await Delivery.findById(deliveryId);

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	const requester = await User.findOne({ email: requesterEmail }).select("roles");

	if (!requester) {
		throw new Error("Unauthorized");
	}

	if (requester._id && delivery.sender.toString() !== requester._id.toString()) {
		throw new Error("You can only cancel your own deliveries");
	}

	if (delivery.status === "delivered") {
		throw new Error("Delivered delivery cannot be cancelled");
	}

	if (delivery.status === "cancelled") {
		throw new Error("Delivery already cancelled");
	}

	delivery.status = "cancelled";
	await delivery.save();

	return delivery;
};

export const updateClientLocation = async (deliveryId, clientId, location) => {
	if (!clientId) {
		throw new Error("Unauthorized");
	}

	if (!deliveryId) {
		throw new Error("Delivery id is required");
	}

	const lat = Number(location?.lat);
	const lng = Number(location?.lng);

	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		throw new Error("lat and lng are required numbers");
	}

	const delivery = await Delivery.findById(deliveryId);
	if (!delivery) {
		throw new Error("Delivery not found");
	}

	if (!delivery.client) {
		throw new Error("Delivery has no assigned client");
	}

	if (delivery.client.toString() !== clientId.toString()) {
		throw new Error("You can only update your own delivery location");
	}

	delivery.clientLocation = { lat, lng };
	await delivery.save();

	return delivery.clientLocation;
};

export const updateClientLocationUnauthorized = async (deliveryId, location) => {
	console.log("Updating client location without authentication for delivery ID:", deliveryId);
	if (!deliveryId) {
		throw new Error("Delivery id is required");
	}

	const lat = Number(location?.lat);
	const lng = Number(location?.lng);

	console.log("Received location update:", { lat, lng });

	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		throw new Error("lat and lng are required numbers");
	}

	const delivery = await Delivery.findById(deliveryId);
	if (!delivery) {
		throw new Error("Delivery not found");
	}

	console.log("Before update, current client location:", delivery.clientLocation);

	delivery.clientLocation = { lat, lng };
	await delivery.save();

	console.log("After update, new client location:", delivery.clientLocation);

	return delivery.clientLocation;
};

export const getDeliveryByTrackingId = async (trackingId) => {
	if (!trackingId) {
		throw new Error("Tracking id is required");
	}

	const normalizedTrackingCode = trackingId.trim().toUpperCase();

	const delivery = await Delivery.findOne({
		trackingCode: normalizedTrackingCode,
	});

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	let driver = null;

	if (delivery.deliveredBy) {
		const driverData = await User.findById(delivery.deliveredBy)
			.select("firstName lastName phoneNumber");

		if (driverData) {
			driver = {
				fullName: `${driverData.firstName} ${driverData.lastName}`,
				phoneNumber: driverData.phoneNumber,
			};
		}
	}

	return {
		...delivery.toObject(),
		driver,
	};
};

export const checkCurrentLocationByTrackingId = async (trackingId) => {
	if (!trackingId) {
		throw new Error("Tracking id is required");
	}

	const normalizedTrackingCode = trackingId.trim().toUpperCase();
	const delivery = await Delivery.findOne({ trackingCode: normalizedTrackingCode }).select("trackingCode currentLocation");

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	const lat = Number(delivery?.currentLocation?.lat);
	const lng = Number(delivery?.currentLocation?.lng);
	const hasCurrentLocation = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

	return {
		trackingCode: delivery.trackingCode,
		hasCurrentLocation,
		currentLocation: hasCurrentLocation ? { lat, lng } : null,
	};
};

export const checkCurrentLocationByDeliveryId = async (deliveryId) => {
	if (!deliveryId) {
		throw new Error("Delivery id is required");
	}

	if (!/^[a-fA-F0-9]{24}$/.test(deliveryId)) {
		throw new Error("Invalid delivery id");
	}

	const delivery = await Delivery.findById(deliveryId).select("trackingCode currentLocation");

	if (!delivery) {
		throw new Error("Delivery not found");
	}

	const lat = Number(delivery?.currentLocation?.lat);
	const lng = Number(delivery?.currentLocation?.lng);
	const hasCurrentLocation = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

	return {
		deliveryId: delivery._id,
		trackingCode: delivery.trackingCode,
		hasCurrentLocation,
		currentLocation: hasCurrentLocation ? { lat, lng } : null,
	};
};

export const updateDelivery = async (trackingId, requesterId, updates) => {
	// if (!requesterId) {
	// 	throw new Error("Unauthorized");
	// }

	if (!trackingId) {
		throw new Error("Tracking id is required");
	}

	const normalizedTrackingCode = trackingId.trim().toUpperCase();
	const delivery = await Delivery.findOne({ trackingCode: normalizedTrackingCode });
	if (!delivery) {
		throw new Error("Delivery not found");
	}

	if (!updates || typeof updates !== "object") {
		throw new Error("Update payload is required");
	}

	const allowedFields = [
		"pickupAddress",
		"deliveryAddress",
		"packageDetails",
		"estimatedTime",
		"distance",
		"currentLocation",
		"senderLocation",
		"clientLocation",
	];

	let hasChanges = false;

	for (const field of allowedFields) {
		if (updates[field] === undefined) {
			continue;
		}

		if (["currentLocation", "senderLocation"].includes(field)) {
			const normalized = normalizeCoordinates(updates[field]);
			if (!normalized) {
				throw new Error(`${field} must contain valid lat and lng numbers`);
			}
			delivery[field] = normalized;
			hasChanges = true;
			continue;
		}

		delivery[field] = updates[field];
		hasChanges = true;
	}

	if (!hasChanges) {
		throw new Error("No valid fields provided for update");
	}

	await delivery.save();
	console.log(`Delivery ${trackingId} updated successfully with changes:`, updates);
	return delivery;
};

