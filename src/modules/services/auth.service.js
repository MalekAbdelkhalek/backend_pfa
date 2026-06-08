//changed
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import generateCode from "../utils/generateCode.js";
import sendEmail from "../utils/sendEmail.js";
import generateVerificationEmail from "../utils/generateVerificationEmail.js";
import crypto from "crypto";
import { generateAccessToken, generateRefreshToken } from "../utils/generateToken.js";

const parseMaybeJSON = (value) => {
  if (typeof value !== "string") return value;

  const trimmed = value.trim();
  const isJSONObject = trimmed.startsWith("{") && trimmed.endsWith("}");
  const isJSONArray = trimmed.startsWith("[") && trimmed.endsWith("]");

  if (!isJSONObject && !isJSONArray) return value;

  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
};

const toBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return value;

  const lowered = value.toLowerCase();
  if (lowered === "true") return true;
  if (lowered === "false") return false;

  return value;
};

const toNumber = (value) => {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.trim() === "") return value;

  const numeric = Number(value);
  return Number.isNaN(numeric) ? value : numeric;
};

const normalizeSignupData = (data) => {
  const normalized = { ...data };

  const jsonFields = [
    "defaultDeliveryAddress",
    "defaultPickupAddress",
    "currentLocation",
    "vehicle",
    "savedAddresses",
    "roles",
  ];

  jsonFields.forEach((field) => {
    if (normalized[field] !== undefined) {
      normalized[field] = parseMaybeJSON(normalized[field]);
    }
  });

  const booleanFields = [
    "isActive",
    "driverVerified",
    "isAvailable",
    "isBusiness",
    "isResetCodeVerified",
    "isDriver",
    "isSender",
    "isClient",
  ];

  booleanFields.forEach((field) => {
    if (normalized[field] !== undefined) {
      normalized[field] = toBoolean(normalized[field]);
    }
  });

  const numberFields = ["totalDeliveries", "totalOrdersReceived", "totalOrdersSent"];

  numberFields.forEach((field) => {
    if (normalized[field] !== undefined) {
      normalized[field] = toNumber(normalized[field]);
    }
  });

  return normalized;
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

const createKeycloakUser = async (userData) => {
  const token = await getAdminToken();

  const res = await fetch("http://localhost:4000/admin/realms/EyeWay/users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      username: userData.email,
      email: userData.email,
      enabled: false,
      firstName: userData.firstName,
      lastName: userData.lastName,
      credentials: [
        {
          type: "password",
          value: userData.password,
          temporary: false,
        },
      ],
    }),
  });

  // Get created user ID
  const location = res.headers.get("location");
  const keycloakId = location.split("/").pop();

  return keycloakId;
};

const assignRealmRole = async (userId, roleName) => {
  const token = await getAdminToken();

  // Get role
  const roleRes = await fetch(`http://localhost:4000/admin/realms/EyeWay/roles/${roleName}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const role = await roleRes.json();

  // Assign role
  await fetch(`http://localhost:4000/admin/realms/EyeWay/users/${userId}/role-mappings/realm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify([role]),
  });
};

const signupRequest = async (data) => {
  const normalizedData = normalizeSignupData(data);
  console.log("Normalized signup data:", normalizedData);
  const {
    firstName,
    lastName,
    email,
    password,
    phoneNumber,
    profilePicture,
    identityDocument,
    ...rest
  } = normalizedData;

  const existingUser = await User.findOne({ email });
  console.log("Existing user check for email:", email, "Found:", !!existingUser, "Active:", existingUser?.isActive);
  if (existingUser && existingUser.isActive) {
    throw new Error("User already exists");
  }

  console.log("Creating user with email:", email);
  console.log("First name:", firstName);
  console.log("Last name:", lastName);
  console.log("Phone number:", phoneNumber);
  console.log("Password provided:", !!password);

  if (!firstName || !lastName || !email || !password || !phoneNumber) {
    throw new Error("Missing required fields");
  }else{
    console.log("All required fields are present for email:", email);
  }


  // 🔥 1. Create user in Keycloak
  const keycloakId = await createKeycloakUser({
    firstName,
    lastName,
    email,
    password,
  });

  console.log("Created Keycloak user with ID:", keycloakId);

  // 🔥 2. Determine roles
  let roles = ["client"];

  if (normalizedData.isDriver) {
    roles = ["client", "driver"];
  } else if (normalizedData.isSender) {
    roles = ["client", "sender"];
  }

  // 🔥 3. Assign roles in Keycloak
  for (const role of roles) {
    await assignRealmRole(keycloakId, role);
  }

  // 🔥 4. Prepare MongoDB data (NO password)
  const allowedModelFields = Object.keys(User.schema.obj);
  const modelFieldsFromPayload = allowedModelFields.reduce((acc, field) => {
    if (rest[field] !== undefined) {
      acc[field] = rest[field];
    }
    return acc;
  }, {});
  console.log("Model fields from payload:", modelFieldsFromPayload);
  const hashedPassword = await bcrypt.hash(password, 10);
  const fullname = `${firstName} ${lastName}`;

  const user = new User({
    ...modelFieldsFromPayload,
    keycloakId,
    firstName,
    lastName,
    fullname,
    email,
    phoneNumber,
    roles,
    isActive: false,
    verificationCode: generateCode(),
    verificationCodeExpires: new Date(Date.now() + 10 * 60 * 1000),
    profilePicture: profilePicture || null,
    identityDocument: identityDocument || null,
    password: hashedPassword,
  });

  // log the verification code for debugging
  console.log("Generated verification code for user:", user.verificationCode);

  // 🔥 5. Save in MongoDB
  await user.save();

  const html = generateVerificationEmail(user.verificationCode, "signup");
  await sendEmail(email, "Finalisez votre inscription", html);

  return { message: "Verification code sent" };
};

const enableKeycloakUser = async (token, keycloakId) => {
  await fetch(`http://localhost:4000/admin/realms/EyeWay/users/${keycloakId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      enabled: true,
      emailVerified: true,  
    }),
  });
};


const signupVerify = async (email, code) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error("User not found");

  console.log("Verifying code for user:", email);

  if (user.verificationCode !== code) {
    console.log("Provided code:", code);
    console.log("Expected code:", user.verificationCode);
    throw new Error("Invalid code");
  }

  console.log("Code matches for user:", email);
  if (user.verificationCodeExpires < Date.now()) {
    throw new Error("Code expired");
  }
  console.log("Verification successful for user:", email);

  const token = await getAdminToken();
  console.log("Admin token obtained for Keycloak operations");
  await enableKeycloakUser(token, user.keycloakId);

  user.isActive = true;
  user.verificationCode = null;
  user.verificationCodeExpires = null;
  await user.save();

  return { message: "Account verified. Please login." };
};

const login = async ({ email, phoneNumber, password }) => {
  const normalizedEmail = typeof email === "string" ? email.trim() : null;
  const normalizedPhone = typeof phoneNumber === "string" ? phoneNumber.trim() : null;

  if (!normalizedEmail && !normalizedPhone) {
    throw new Error("Email or phone number is required");
  }

  const user = await User.findOne({
    $or: [
      ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
      ...(normalizedPhone ? [{ phoneNumber: normalizedPhone }] : []),
    ],
  });

  if (!user || !user.isActive) {
    throw new Error("User not found or not active");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid credentials");
  }

  const accessToken = generateAccessToken(user._id, user.email, user.roles);
  const refreshToken = generateRefreshToken(user._id, user.email, user.roles);

  user.refreshTokenHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await user.save();

  return { accessToken, refreshToken };
};

const refreshAccessToken = async (incomingToken) => {
  if (!incomingToken) throw new Error("No refresh token provided");

  const hashedToken = crypto.createHash("sha256").update(incomingToken).digest("hex");
  const user = await User.findOne({ refreshTokenHash: hashedToken });
  if (!user) throw new Error("Invalid refresh token");

  const newAccessToken = generateAccessToken(user._id, user.email, user.roles);
  const newRefreshToken = generateRefreshToken(user._id, user.email, user.roles);
  user.refreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");
  await user.save();

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};
// ...existing code...

const logout = async (req) => {
  const cookieToken = req?.cookies?.refreshToken;

  const authHeader = req?.headers?.authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  const bodyToken = req?.body?.refreshToken;
  const headerToken = req?.headers?.["x-refresh-token"];

  const incomingToken = cookieToken || bearerToken || bodyToken || headerToken;
  if (!incomingToken) return false;

  const hashedToken = crypto.createHash("sha256").update(incomingToken).digest("hex");
  const user = await User.findOne({ refreshTokenHash: hashedToken });

  if (user) {
    user.refreshTokenHash = null;
    await user.save();
  }

  return true;
};

// ...existing code...

export default {
  signupRequest,
  signupVerify,
  login,
  refreshAccessToken,
  logout
};