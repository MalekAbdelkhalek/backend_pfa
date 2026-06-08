//changed
import * as userService from "../services/user.service.js";

export const getCurrentUser = async (req, res) => {
  try {
    const user = await userService.getCurrentUser(req.user.email);
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  } 
};

export const getUserById = async (req, res) => {
  try {
    const user = await userService.getUserById(req.params.id);
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateCurrentUser = async (req, res) => {
  console.log("FILES:", req.files);
  console.log("BODY:", req.body);

  try {
    const payload = {
      ...req.body,
      vehicle: {
        ...(req.body.vehicle || {}),

        ...(req.files?.vehiclePicture?.[0]?.path && {
          vehiclePicture: req.files.vehiclePicture[0].path,
        }),
      },

      ...(req.files?.profilePicture?.[0]?.path && {
        profilePicture: req.files.profilePicture[0].path,
      }),

      ...(req.files?.identityDocument?.[0]?.path && {
        identityDocument: req.files.identityDocument[0].path,
      }),
    };

    const updatedUser = await userService.updateCurrentUser(
      req.user.email,
      payload
    );

    res.status(200).json(updatedUser);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteCurrentUser = async (req, res) => {
  try {
    const result = await userService.deleteCurrentUser(req.user.sub);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getUserDeliveries = async (req, res) => {
  try {
    const deliveries = await userService.getUserDeliveries(req.user.sub);
    res.status(200).json(deliveries);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};