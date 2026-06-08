import passwordService from "../services/password.service.js";

// 🔹 Request password reset
const requestReset = async (req, res) => {
  try {
    const { email } = req.body;
    const result = await passwordService.requestReset(email);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Verify reset code
const verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    const result = await passwordService.verifyResetCode(email, code);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Reset password
const resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const result = await passwordService.resetPassword(email, newPassword);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// 🔹 Change password
const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await passwordService.changePassword(
      req.user.sub, // from JWT middleware
      oldPassword,
      newPassword
    );
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export default {
  requestReset,
  verifyResetCode,
  resetPassword,
  changePassword
};