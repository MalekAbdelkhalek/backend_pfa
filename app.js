import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(cors({
  origin: true,
  credentials: true
}));

import authRoutes from "./src/modules/routes/auth.routes.js";
import passwordRoutes from "./src/modules/routes/password.routes.js";
import userRoutes from "./src/modules/routes/user.routes.js";
import adminRoutes from "./src/modules/routes/admin.routes.js";
import deliveryRoutes from "./src/modules/routes/delivery.routes.js";

app.use("/api/auth", authRoutes);
app.use("/api/password", passwordRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/deliveries", deliveryRoutes);
export default app;
