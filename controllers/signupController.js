import bcrypt from "bcrypt";
import crypto from "crypto";
import User from "../models/user.js";
import SignupVerification from "../models/signupVerification.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  validateUsername,
  validatePassword,
  normalizeEmail,
  isValidEmail,
} from "../utils/validators.js";

export const handleNewUser = async (req, res) => {
  const { username, password } = req.body;
  const email = normalizeEmail(req.body.email);

  const usernameError = validateUsername(username);
  if (usernameError) {
    return res.status(400).json({ message: usernameError });
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Valid email is required" });
  }

  try {
    const duplicate = await User.findOne({
      $or: [{ username: username.trim() }, { email }],
    }).lean();

    if (duplicate) {
      return res.status(409).json({ message: "Username or email already exists" });
    }

    const hashedPwd = await bcrypt.hash(password, 10);

    await SignupVerification.deleteMany({ email });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await SignupVerification.create({
      email,
      username: username.trim(),
      passwordHash: hashedPwd,
      otpHash,
      expiresAt,
    });

    await sendEmail(
      email,
      "Verify Your Email",
      `Your verification code is ${otp}. It expires in 10 minutes.`
    );

    return res.json({ message: "Verification code sent" });
  } catch {
    return res.status(500).json({ message: "Unable to create account" });
  }
};
