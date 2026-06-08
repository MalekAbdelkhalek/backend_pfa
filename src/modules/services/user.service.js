//changed
import User from "../models/User.js";
import Delivery from "../models/Delivery.js";

export const getCurrentUser = async (userEmail) => {
  console.log("Fetching current user with email:", userEmail);
  const user = await User.findOne({ email: userEmail }).select("-password -refreshToken");

  if (!user) {
    throw new Error("User not found");
  }
  return user;
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId).select(
    "-password -refreshToken -verificationCode -resetPasswordCode"
  );

  if (!user) {
    throw new Error("User not found");
  }

  return user;
};

const getAdminToken = async () => {
  const res = await fetch("http://localhost:4000/realms/master/protocol/openid-connect/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: "admin-cli",
      username: "admin",
      password: "admin",
      grant_type: "password",
    }),
  });

  const data = await res.json();
  return data.access_token;
};


const updateKeycloakUser = async (keycloakId, updates) => {
  const token = await getAdminToken();

  const body = {};

  if (updates.firstName) body.firstName = updates.firstName;
  if (updates.lastName) body.lastName = updates.lastName;
  if (updates.email) body.email = updates.email;
  if (updates.email) body.username = updates.email;

  await fetch(`http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
};


export const updateCurrentUser = async (userEmail, updateData) => {
  console.log("Updating user with email:", userEmail, "and data:", updateData);
  // if there is no vehicle image, dont update anything (just for the test)
  // if (!updateData.vehicle?.vehiclePicture) {
  //   console.log("No vehicle picture to update");
  //   console.log("vehicle color:", updateData.vehicle?.color);
  //   return;
  // }
  
  // Prevent updating sensitive fields
  const forbiddenFields = [
    "password",
    "refreshToken",
    "verificationCode",
    "resetPasswordCode",
  ];

  forbiddenFields.forEach(field => delete updateData[field]);

  const user = await User.findOne({ email: userEmail });
    if (!user) {
      throw new Error("User not found");
    }

    // ✅ Normalize roles (important for FormData)
  if (updateData.roles) {
    if (typeof updateData.roles === "string") {
      try {
        updateData.roles = JSON.parse(updateData.roles);
      } catch (e) {
        throw new Error("Invalid roles format");
      }
    }

    // If roles[] was used in frontend
    if (Array.isArray(updateData["roles[]"])) {
      updateData.roles = updateData["roles[]"];
      delete updateData["roles[]"];
    }
  }

  const setUpdates = { ...updateData };

  if (
    setUpdates.defaultDeliveryAddress &&
    typeof setUpdates.defaultDeliveryAddress === "object" &&
    !Array.isArray(setUpdates.defaultDeliveryAddress)
  ) {
    const addressFields = ["street", "city", "state", "zipCode", "country"];

    for (const field of addressFields) {
      if (setUpdates.defaultDeliveryAddress[field] !== undefined) {
        setUpdates[`defaultDeliveryAddress.${field}`] =
          setUpdates.defaultDeliveryAddress[field];
      }
    }

    delete setUpdates.defaultDeliveryAddress;
  }

  if (!user.vehicle || Object.keys(user.vehicle.toObject?.() || {}).length === 0) {
    console.log("Initializing vehicle object");

    await User.findByIdAndUpdate(user._id, {
      $set: { vehicle: {} }
    });
  }
  // ✅ Handle vehicle nested update safely
  if (
    setUpdates.vehicle &&
    typeof setUpdates.vehicle === "object" &&
    !Array.isArray(setUpdates.vehicle)
  ) {
    const vehicleFields = ["licensePlate", "color", "vehicleType", "vehiclePicture"];

    for (const field of vehicleFields) {
      if (setUpdates.vehicle[field] !== undefined) {
        setUpdates[`vehicle.${field}`] = setUpdates.vehicle[field];
      }
    }

    delete setUpdates.vehicle; // ⚠️ VERY IMPORTANT
  }

  console.log("Prepared update data:", setUpdates);

  // 🔥 Sync with Keycloak IF needed
  if (setUpdates.firstName || setUpdates.lastName || setUpdates.email) {
    console.log("Updating Keycloak user with ID:", user.keycloakId, "and updates:", setUpdates);
    await updateKeycloakUser(user.keycloakId, setUpdates);
  }

  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    { $set: setUpdates },
    { new: true, runValidators: true }
  ).select("-password -refreshToken");

  if (!updatedUser) {
    throw new Error("User not found");
  }

  return updatedUser;
};

const deleteKeycloakUser = async (keycloakId) => {
  const token = await getAdminToken();

  await fetch(`http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

export const deleteCurrentUser = async (userId) => {
  // Soft delete: set isActive to false and clear refreshToken
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }
  // 🔥 Delete from Keycloak
  await deleteKeycloakUser(user.keycloakId);
  user.isActive = false;
  user.refreshToken = null; // force logout
  await user.save();


  return { message: "User deleted successfully" };
};

export const getUserDeliveries = async (userId) => {
  const user = await User.findById(userId).select("roles");

  if (!user) {
    throw new Error("User not found");
  }

  const isSender = user.roles?.includes("sender");
  const isClient = user.roles?.includes("client");

  if (!isSender && !isClient) {
    throw new Error("User must have sender or client role");
  }

  const buildDeliveryQuery = (filter) =>
    Delivery.find(filter)
      .sort({ createdAt: -1 })
      .populate("sender", "firstName lastName email phoneNumber profilePicture")
      .populate("client", "firstName lastName email phoneNumber profilePicture")
      .populate("deliveredBy", "firstName lastName email phoneNumber profilePicture");

  if (isSender) {
    const [sentDeliveries, receivedDeliveries] = await Promise.all([
      buildDeliveryQuery({ sender: userId }),
      buildDeliveryQuery({ client: userId }),
    ]);

    return {
      sentDeliveries,
      receivedDeliveries,
    };
  }

  const receivedDeliveries = await buildDeliveryQuery({ client: userId });

  return { receivedDeliveries };
};