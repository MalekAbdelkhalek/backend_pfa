import dotenv from "dotenv";
import http from "http";
import app from "./app.js";
import connectDB from "./src/modules/config/db.js";
import dns from "dns";
dns.setServers(['8.8.8.8', '8.8.8.4']);

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();

    const server = http.createServer(app);

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();