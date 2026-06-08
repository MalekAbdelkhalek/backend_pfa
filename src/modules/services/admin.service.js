// changed
import User from "../models/User.js";
import Delivery from "../models/Delivery.js";
import generateVerificationApprovedEmail from "../utils/generateVerificationApprovedEmail.js"
import generateWelcomeEmail from "../utils/generateWelcomeEmail.js";
import sendEmail from "../utils/sendEmail.js";
import bcrypt from "bcryptjs";


const assignRolesToKeycloakUser = async (keycloakId, roles) => {
  const token = await getAdminToken();

  // Fetch all realm roles
  const rolesResponse = await fetch(
    "http://localhost:4000/admin/realms/EyeWay/roles",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const availableRoles = await rolesResponse.json();

  // Keep only roles that exist in Keycloak
  const rolesToAssign = availableRoles.filter((role) =>
    roles.includes(role.name)
  );

  if (rolesToAssign.length === 0) {
    console.log("No matching Keycloak roles found");
    return;
  }

  const assignResponse = await fetch(
    `http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}/role-mappings/realm`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(
        rolesToAssign.map((role) => ({
          id: role.id,
          name: role.name,
        }))
      ),
    }
  );

  if (!assignResponse.ok) {
    const error = await assignResponse.text();
    throw new Error(`Failed assigning roles: ${error}`);
  }
};


// ---------------- GET USERS BY ROLE ---------------- 

export const getUsersByRole = async (role) => {
  const users = await User.find({
    roles: role,
  });

  for (const user of users) {
    console.log(`User ${user.email} has keycloakId: ${user.keycloakId}`);
  }

  for (const user of users) {
    const needsMigration =
      !user.keycloakId ||
      !user.firstName ||
      !user.lastName;
    
    console.log(`Checking if user ${user.email} needs migration:`, {
      needsMigration
    });

    if (!needsMigration) continue;

    try {
      // Split fullname
      const fullname = user.fullname?.trim() || "";

      const nameParts = fullname.split(" ").filter(Boolean);

      const firstName = nameParts[0] || "User";
      const lastName =
        nameParts.length > 1
          ? nameParts.slice(1).join(" ")
          : "Unknown";

      // IMPORTANT:
      // This only works if you have the original password stored.
      // If password is hashed in MongoDB, Keycloak cannot use it.
      const password = "Test/123"; // You should ideally have a way to reset password after migration

      console.log(`Migrating user ${user.email} to Keycloak with firstName: ${firstName}, lastName: ${lastName}`);

      const keycloakId = await createKeycloakUser({
        firstName,
        lastName,
        email: user.email,
        password,
      });

      await assignRolesToKeycloakUser(
        keycloakId,
        user.roles // ["client", "driver"]
      );

      console.log(`Created Keycloak user with ID: ${keycloakId} for email: ${user.email}`);

      // Update MongoDB user with Keycloak ID and split names

      user.firstName = firstName;
      user.lastName = lastName;
      user.keycloakId = keycloakId;

      await user.save();

      console.log(
        `Migrated ${user.email} to Keycloak (${keycloakId})`
      );
    } catch (err) {
      console.log(
        `Failed migrating ${user.email}:`,
        err.message
      );
    }
  }

  return await User.find({
    roles: role,
  }).select("-password -refreshToken");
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

/ ---------------- UPDATE ANY USER ---------------- /

const updateKeycloakUser = async (keycloakId, updates) => {
  const token = await getAdminToken();

  const body = {};

  if (updates.firstName) body.firstName = updates.firstName;
  if (updates.lastName) body.lastName = updates.lastName;
  if (updates.email) body.email = updates.email;
  if (updates.email) body.username = updates.email; // Keep username in sync with email

  // 🔥 THIS IS THE NEW PART
  if (typeof updates.isActive === "boolean") {
    body.enabled = updates.isActive;
  }

  console.log("Sending to Keycloak:", body);

  const res = await fetch(
    `http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    }
  );

  console.log("Keycloak status:", res.status);

  const text = await res.text();
  console.log("Keycloak response body:", text);

  if (!res.ok) {
    throw new Error(`Keycloak error: ${text}`);
  }
};

export const updateUserByAdmin = async (userId, updateData) => {
  console.log("Admin updating user with ID:", userId, "and data:", updateData);

  const forbiddenFields = ["password", "refreshToken"];
  forbiddenFields.forEach(field => delete updateData[field]);

  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  if (
    updateData.firstName ||
    updateData.lastName ||
    updateData.email ||
    typeof updateData.isActive === "boolean"
  ) {
    console.log("Updating Keycloak user...");
    await updateKeycloakUser(user.keycloakId, updateData);
  }

  console.log("Updating MongoDB with:", updateData);

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updateData }, // 🔥 FIX HERE
    { new: true, runValidators: true }
  ).select("-password -refreshToken");

  console.log("Updated user result:", updatedUser);

  return updatedUser;
};

/ ---------------- DELETE ANY USER ---------------- /

const deleteKeycloakUser = async (keycloakId) => {
  const token = await getAdminToken();

  await fetch(`http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  
};

export const deleteUserByAdmin = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  // 🔥 Delete from Keycloak
  await deleteKeycloakUser(user.keycloakId);

  user.isActive = false;
  user.refreshToken = null; // force logout
  await user.save();

  return { message: "User deactivated successfully" };
};
/ ---------------- VERIFY DRIVER ---------------- /

export const verifyDriver = async (userId) => {
  const user = await User.findById(userId);

  if (!user) throw new Error("User not found");

  if (!user.roles.includes("driver")){
      // Ensure "driver" role is present and only once
      user.roles = user.roles.filter(role => role !== "driver").concat("driver");
  }

  user.driverVerified = true;
  await user.save();

  // Send verification email
  const html = generateVerificationApprovedEmail(user.firstName, user.lastName, "driver");
  await sendEmail(user.email, "Votre compte chauffeur a été vérifié", html);

  return user;
};

/ ---------------- VERIFY SENDER ---------------- */

export const verifySender = async (userId) => {
  const user = await User.findById(userId);

  if (!user) throw new Error("User not found");

  if (!user.roles.includes("sender")){
    // Ensure "sender" role is present and only once
      user.roles = user.roles.filter(role => role !== "sender").concat("sender");
  }

  user.senderVerified = true;
  await user.save();

  // Send verification email
  const html = generateVerificationApprovedEmail(user.firstName, user.lastName, "sender");
  await sendEmail(user.email, "Votre compte expéditeur a été vérifié", html);

  return user;
};

/**
 * Create a new user by admin */

const createKeycloakUser = async ({ firstName, lastName, email, password }) => {
  const token = await getAdminToken();

  const response = await fetch(
    "http://localhost:4000/admin/realms/EyeWay/users",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        username: email,
        email,
        firstName,
        lastName,
        enabled: true,
        emailVerified: true,  
        credentials: [
          {
            type: "password",
            value: password,
            temporary: false,
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to create user in Keycloak");
  }

  // 🔥 Extract user ID from Location header
  const location = response.headers.get("location");
  const keycloakId = location.split("/").pop();

  return keycloakId;
};
export const createUserByAdmin = async (userData) => {
  const { firstName, lastName, email, password, phoneNumber, roles} = userData;

  if (!firstName || !lastName || !email || !password || !phoneNumber || !roles || roles.length === 0) {
    throw new Error("Missing required fields or roles");
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser && existingUser.isActive) {
    throw new Error("User already exists");
  }

  const keycloakId = await createKeycloakUser({
    firstName,
    lastName,
    email,
    password,
  });

  await assignRolesToKeycloakUser(
    keycloakId,
    roles
  );

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Prepare new user object
  const newUser = new User({
    firstName,
    lastName,
    email,
    password: hashedPassword,
    phoneNumber,
    roles,
    keycloakId, // ⭐ VERY IMPORTANT
    isActive: true,
  });

  // Role-specific defaults
  if (roles.includes("driver")) {
    newUser.driverVerified = true; // optional: mark as verified immediately
    newUser.isAvailable = true;
  }

  if (roles.includes("sender")) {
    newUser.senderVerified = true; // optional
  }

  // Save user
  await newUser.save();

  // Optionally, send verification/approval email depending on role
  if (roles.includes("driver")) {
    const html = generateWelcomeEmail(newUser.firstName, newUser.lastName, "driver");
    await sendEmail(newUser.email, "Bienvenue sur EyeWay !", html);
  } else if (roles.includes("sender")) {
    const html = generateWelcomeEmail(newUser.firstName, newUser.lastName, "sender");
    await sendEmail(newUser.email, "Bienvenue sur EyeWay !", html);
  } else if (roles.includes("client")) {
    const html = generateWelcomeEmail(newUser.firstName, newUser.lastName, "client");
    await sendEmail(newUser.email, "Bienvenue sur EyeWay !", html);
  } else if (roles.includes("admin")) {
    const html = generateWelcomeEmail(newUser.firstName, newUser.lastName, "admin");
    await sendEmail(newUser.email, "Bienvenue sur EyeWay !", html);
  } 

  return newUser;
};

// ---------------- GET ALL DELIVERIES ---------------- /

export const getAllDeliveriesForAdmin = async () => {
  const deliveries = await Delivery.find()
    .populate("sender", "firstName lastName")
    .populate("client", "firstName lastName")
    .populate("deliveredBy", "firstName lastName");

  return deliveries.map(d => ({
    ...d.toObject(), // keeps ALL fields
    senderName: d.sender ? `${d.sender.firstName} ${d.sender.lastName}` : null,
    clientName: d.client ? `${d.client.firstName} ${d.client.lastName}` : null,
    driverName: d.deliveredBy ? `${d.deliveredBy.firstName} ${d.deliveredBy.lastName}` : null
  }));
};

// ---------------- DELETE DELIVERY BY ADMIN ---------------- /

export const deleteDeliveryByAdmin = async (deliveryId) => {
  const deleted = await Delivery.findByIdAndDelete(deliveryId);

  if (!deleted) {
    throw new Error("Delivery not found");
  }

  return { message: "Delivery permanently deleted" };
};