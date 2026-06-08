import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema({
  // trackingCode: String
  //The sender will send this to the client in order to track the delivery 
  trackingCode: { 
    type: String, 
    required: true, 
    unique: true, 
    trim: true 
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  deliveredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  // pickupAddress: Address(sender location)
  pickupAddress: {
    street: { type: String },
    city: { type: String },
    state: String,
    zipCode: String,
    country: { type: String, default: "Tunisia" }
  },

  // deliveryAddress: Address(client location)
  deliveryAddress: {
    street: { type: String },
    city: { type: String },
    state: String,
    zipCode: String,
    country: { type: String, default: "Tunisia" }
  },

  // packageDetails: Package
  packageDetails: {
    title :String ,
    // Still not used 
    description: String,
    weight: Number,
    dimensions: {
      width: Number,
      height: Number,
      length: Number
    }, //changed
    type: { type: String } 
  },

  // status: DeliveryStatus
  status: {
    type: String,
    enum: ["pending", "picked_up", "in_transit", "delivered", "cancelled","assigned"],
    default: "pending"
  },

  // currentLocation: Coordinates
  currentLocation: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },
  senderLocation: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },
  clientLocation: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },

  estimatedTime: { 
    type: Number 
  },

  // distance: Double
  distance: { 
    type: Number 
  }

}, { 
  timestamps: true 
});

const Delivery = mongoose.model("Delivery", deliverySchema);

export default Delivery;