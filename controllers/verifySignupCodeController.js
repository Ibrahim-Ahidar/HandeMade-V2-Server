import crypto from "crypto";
import User from "../models/user.js";
import SignupVerification from "../models/signupVerification.js";
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  sendAuthResponse,
  persistRefreshToken,
} from "../utils/authTokens.js";
import { normalizeEmail } from "../utils/validators.js";

const MAX_ATTEMPTS = 5;

const verifySignupCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { code } = req.body;
  const codeString = (Array.isArray(code) ? code.join("") : String(code ?? "")).trim();

  if (!email || !/^\d{6}$/.test(codeString)) {
    return res.status(400).json({ message: "Invalid code" });
  }

  const record = await SignupVerification.findOne({ email });
  if (!record) {
    return res.status(400).json({ message: "Invalid code" });
  }

  if (new Date(record.expiresAt).getTime() < Date.now()) {
    await SignupVerification.deleteMany({ email });
    return res.status(400).json({ message: "Code expired. Request a new one." });
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await SignupVerification.deleteMany({ email });
    return res.status(400).json({ message: "Too many attempts. Request a new code." });
  }

  const hash = crypto.createHash("sha256").update(codeString).digest("hex");

  if (hash !== record.otpHash) {
    record.attempts += 1;
    await record.save();
    return res.status(400).json({ message: "Invalid code" });
  }

  const duplicate = await User.findOne({
    $or: [{ username: record.username }, { email: record.email }],
  }).lean();

  if (duplicate) {
    await SignupVerification.deleteMany({ email });
    return res.status(409).json({ message: "Username or email already exists" });
  }

  try {
    const user = await User.create({
      username: record.username,
      email: record.email,
      password: record.passwordHash,
    });

    await SignupVerification.deleteMany({ email });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await persistRefreshToken(User, user._id, refreshToken);

    setRefreshCookie(res, refreshToken);

    return sendAuthResponse(res, 201, user, accessToken);
  } catch {
    return res.status(500).json({ message: "Unable to create account" });
  }
};

export default verifySignupCode;
