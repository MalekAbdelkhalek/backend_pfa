//changed
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  fullname: { type: String },
  email: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  profilePicture: { type: String, default: null },
  keycloakId: { type: String, required: true, unique: true },
  isActive: { type: Boolean, default: true },
  password: { type: String},
  verificationCode: String,
  verificationCodeExpires: Date,

  roles: {
    type: [String],
    enum: ["driver", "client", "sender", "admin"],
    required: true,
  },

  // DRIVER fields
  driverVerified: { type: Boolean, default: false },
  identityDocument: String,
  currentLocation: { lat: Number, lng: Number },
  preferedRadius: { type: Number, default: 10 },
  isAvailable: { type: Boolean, default: false },
  totalDeliveries: { type: Number, default: 0 },
  vehicle: {
    licensePlate: String,
    color: String,
    vehicleType: {
      type: String,
      enum: ["Car", "Motorcycle", "Bicycle", "Van", "Truck", "Scooter"],
    },
    vehiclePicture: String,
  },

  // CLIENT fields
  savedAddresses: [String],
  defaultDeliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
  },
  totalOrdersReceived: { type: Number, default: 0 },

  // SENDER fields
  senderVerified: { type: Boolean, default: false },
  companyName: { type: String, trim: true },
  defaultPickupAddress: { street: String, city: String, zipCode: String },
  isBusiness: { type: Boolean },
  businessPhone: { type: String },
  totalOrdersSent: { type: Number },
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

export default User;