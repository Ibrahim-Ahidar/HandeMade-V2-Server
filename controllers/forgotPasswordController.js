import crypto from "crypto";
import User from "../models/user.js";
import PasswordReset from "../models/passwordReset.js";
import { sendEmail } from "../utils/sendEmail.js";
import { normalizeEmail, isValidEmail } from "../utils/validators.js";

const forgotPassword = async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!isValidEmail(email)) {
    return res.json({
      message: "If the email exists, a code was sent",
    });
  }

  const user = await User.findOne({ email });

  if (user) {
    await PasswordReset.deleteMany({ userId: user._id });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await PasswordReset.create({
      userId: user._id,
      otpHash,
      expiresAt,
    });

    await sendEmail(
      user.email,
      "Password Reset Code",
      `Your code is ${otp}. It expires in 10 minutes.`
    );
  }

  return res.json({
    message: "If the email exists, a code was sent",
  });
};

export default forgotPassword;
