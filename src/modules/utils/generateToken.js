import jwt from "jsonwebtoken";

export const generateAccessToken = (userId, email, roles) => {
  return jwt.sign(
    { id: userId, email, roles },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES }
  );
};

export const generateRefreshToken = (userId, email, roles) => {
  return jwt.sign(
    { id: userId, email, roles },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES }
  );
};