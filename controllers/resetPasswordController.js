import crypto from "crypto";
import bcrypt from "bcrypt";
import PasswordReset from "../models/passwordReset.js";
import User from "../models/user.js";
import { validatePassword } from "../utils/validators.js";

const resetPassword = async (req, res) => {
  const { resetToken, newPassword } = req.body;

  if (!resetToken || typeof resetToken !== "string") {
    return res.status(400).json({ message: "Invalid" });
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  const record = await PasswordReset.findOne({ resetToken: hashedToken });

  if (!record || record.expiresAt < Date.now()) {
    return res.status(400).json({ message: "Invalid or expired reset token" });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await User.findByIdAndUpdate(record.userId, {
    password: hashedPassword,
    refreshToken: "",
  });

  await PasswordReset.deleteMany({ userId: record.userId });

  return res.json({ message: "Password updated" });
};

export default resetPassword;
