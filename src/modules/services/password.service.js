// import User from "../models/User.js";
// import bcrypt from "bcryptjs";
// import generateCode from "../utils/generateCode.js";
// import sendEmail from "../utils/sendEmail.js";
// import generateVerificationEmail from "../utils/generateVerificationEmail.js";

// // 🔹 Request password reset
// const requestReset = async (email) => {
//   const user = await User.findOne({ email });
//   if (!user) throw new Error("User not found");

//   const code = generateCode();

//   user.resetPasswordCode = code;
//   user.resetPasswordCodeExpires = Date.now() + 10 * 60 * 1000; // 10 min
//   user.isResetCodeVerified = false;

//   await user.save();

//   const html = generateVerificationEmail(code, "reset");

//   await sendEmail(
//     email,
//     "Réinitialisation de votre mot de passe",
//     html
//   );

//   return { message: "Reset code sent to email" };
// };

// // 🔹 Verify reset code
// const verifyResetCode = async (email, code) => {
//   const user = await User.findOne({ email });
//   if (!user) throw new Error("User not found");

//   if (user.resetPasswordCode !== code || user.resetPasswordCodeExpires < Date.now()) {
//     throw new Error("Invalid or expired code");
//   }

//   user.isResetCodeVerified = true;
//   await user.save();

//   return { message: "Code verified" };
// };

// // 🔹 Reset password
// const resetPassword = async (email, newPassword) => {
//   const user = await User.findOne({ email });
//   if (!user) throw new Error("User not found");

//   if (!user.isResetCodeVerified) throw new Error("Code not verified");

//   const hashedPassword = await bcrypt.hash(newPassword, 10);
//   user.password = hashedPassword;

//   // clear reset fields
//   user.resetPasswordCode = null;
//   user.resetPasswordCodeExpires = null;
//   user.isResetCodeVerified = false;

//   await user.save();

//   return { message: "Password reset successful" };
// };

// // 🔹 Change password
// const changePassword = async (userId, oldPassword, newPassword) => {
//   const user = await User.findById(userId);
//   if (!user) throw new Error("User not found");

//   const isMatch = await bcrypt.compare(oldPassword, user.password);
//   if (!isMatch) throw new Error("Old password is incorrect");

//   const hashedPassword = await bcrypt.hash(newPassword, 10);
//   user.password = hashedPassword;

//   // Optional: invalidate refresh token
//   user.refreshToken = null;

//   await user.save();

//   return { message: "Password changed successfully" };
// };

// // ✅ Export all functions as default object for ES Modules
// export default {
//   requestReset,
//   verifyResetCode,
//   resetPassword,
//   changePassword
// };

import User from "../models/User.js"; // <- named import
import bcrypt from "bcryptjs";
import generateCode from "../utils/generateCode.js";
import sendEmail from "../utils/sendEmail.js";
import generateVerificationEmail from "../utils/generateVerificationEmail.js";

// 🔹 Request password reset
const requestReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error("User not found");

  const code = generateCode();

  user.resetPasswordCode = code;
  user.resetPasswordCodeExpires = Date.now() + 10 * 60 * 1000; // 10 min
  user.isResetCodeVerified = false;

  await user.save();

  const html = generateVerificationEmail(code, "reset");
  await sendEmail(email, "Réinitialisation de votre mot de passe", html);

  return { message: "Reset code sent to email" };
};

// 🔹 Verify reset code
const verifyResetCode = async (email, code) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error("User not found");

  if (user.resetPasswordCode !== code || user.resetPasswordCodeExpires < Date.now()) {
    throw new Error("Invalid or expired code");
  }

  user.isResetCodeVerified = true;
  await user.save();

  return { message: "Code verified" };
};

// 🔹 Reset password
const resetPassword = async (email, newPassword) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error("User not found");

  if (!user.isResetCodeVerified) throw new Error("Code not verified");

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;

  // clear reset fields
  user.resetPasswordCode = null;
  user.resetPasswordCodeExpires = null;
  user.isResetCodeVerified = false;

  await user.save();

  return { message: "Password reset successful" };
};

// 🔹 Change password
const changePassword = async (userId, oldPassword, newPassword) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) throw new Error("Old password is incorrect");

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  user.password = hashedPassword;

  // Optional: invalidate refresh token
  user.refreshToken = null;

  await user.save();

  return { message: "Password changed successfully" };
};

// ✅ Export all functions as default object
export default {
  requestReset,
  verifyResetCode,
  resetPassword,
  changePassword
};