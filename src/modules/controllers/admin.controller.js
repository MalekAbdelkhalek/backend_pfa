// changed
import * as adminService from "../services/admin.service.js";

/* -------- GET DRIVERS -------- */
export const getDrivers = async (req, res) => {
  try {
    const drivers = await adminService.getUsersByRole("driver");
    res.status(200).json(drivers);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- GET SENDERS -------- */
export const getSenders = async (req, res) => {
  try {
    const senders = await adminService.getUsersByRole("sender");
    res.status(200).json(senders);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- GET CLIENTS -------- */
export const getClients = async (req, res) => {
  try {
    const clients = await adminService.getUsersByRole("client");
    res.status(200).json(clients);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- GET ADMINS -------- */
export const getAdmins = async (req, res) => {
  try {
    const admins = await adminService.getUsersByRole("admin");
    res.status(200).json(admins);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};



/* -------- ADD USER -------- */
export const addUser = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phoneNumber, roles, ...rest } = req.body;

    // Create user via admin service
    const newUser = await adminService.createUserByAdmin({
      firstName,
      lastName,
      email,
      password,
      phoneNumber,
      roles,
      ...rest,
    });
    res.status(201).json(newUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


/* -------- UPDATE USER -------- */
export const updateUser = async (req, res) => {
  try {
    const updatedUser = await adminService.updateUserByAdmin(
      req.params.id,
      req.body
    );

    res.status(200).json(updatedUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- DELETE USER -------- */
export const deleteUser = async (req, res) => {
  try {
    const result = await adminService.deleteUserByAdmin(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- VERIFY DRIVER -------- */
export const verifyDriver = async (req, res) => {
  try {
    const user = await adminService.verifyDriver(req.params.id);
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* -------- VERIFY SENDER -------- */
export const verifySender = async (req, res) => {
  try {
    const user = await adminService.verifySender(req.params.id);
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* ---------------- GET ALL DELIVERIES ---------------- */
export const getAllDeliveries = async (req, res) => {
  try {
    const deliveries = await adminService.getAllDeliveriesForAdmin();
    res.status(200).json(deliveries);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/* ---------------- DELETE DELIVERY BY ADMIN ---------------- */
export const deleteDelivery = async (req, res) => {
  try {
    const result = await adminService.deleteDeliveryByAdmin(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};