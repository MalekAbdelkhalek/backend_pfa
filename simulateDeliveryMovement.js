import mongoose from "mongoose";
import { updateDelivery } from "./src/modules/services/delivery.service.js";


const MONGO_URI = "mongodb://127.0.0.1:27017/geotrack";
const TRACKING_ID = "DLV-443874-I7OFAU"; // Replace with your actual tracking ID

// Start & end points (pickup → destination or any route)
const start = { lat: 36.8065, lng: 10.1815 };
const end   = { lat: 36.8200, lng: 10.2000 };

// Speed control (bigger = slower movement)
const STEPS = 30;
const INTERVAL_MS = 3000;

// Linear interpolation between 2 points
function interpolate(start, end, factor) {
  return {
    lat: start.lat + (end.lat - start.lat) * factor,
    lng: start.lng + (end.lng - start.lng) * factor,
  };
}

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");

  let step = 0;

  const interval = setInterval(async () => {
    if (step > STEPS) {
      console.log("✅ Simulation finished");
      clearInterval(interval);
      await mongoose.disconnect();
      return;
    }

    const factor = step / STEPS;
    const location = interpolate(start, end, factor);

    try {
      const updated = await updateDelivery(
        TRACKING_ID,
        null,
        {
          currentLocation: location,
        }
      );

      console.log(
        `Step ${step}/${STEPS} →`,
        updated.currentLocation
      );
    } catch (err) {
      console.error("Update error:", err.message);
    }

    step++;
  }, INTERVAL_MS);
}

run();