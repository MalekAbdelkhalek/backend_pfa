import nodemailer from "nodemailer";
import dotenv from "dotenv";

// Load environment variables immediately
dotenv.config();
const transporter = nodemailer.createTransport({
  service: "gmail",
  host: "smtp.gmail.com", 
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendEmail = async (to, subject, html) => {
  await transporter.sendMail({
    from: `"EyeWay" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html // IMPORTANT: use html instead of text
  });
};

export default sendEmail;