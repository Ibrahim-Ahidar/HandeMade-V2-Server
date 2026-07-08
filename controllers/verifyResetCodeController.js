import crypto from "crypto";
import PasswordReset from "../models/passwordReset.js";
import User from "../models/user.js";
import { normalizeEmail } from "../utils/validators.js";

const MAX_ATTEMPTS = 5;

const verifyResetCode = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { code } = req.body;
  const codeString = Array.isArray(code) ? code.join("") : String(code ?? "");

  if (!email || !codeString) {
    return res.status(400).json({ message: "Invalid" });
  }

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "Invalid" });

  const record = await PasswordReset.findOne({ userId: user._id });
  if (!record) return res.status(400).json({ message: "Invalid" });

  if (record.expiresAt < Date.now()) {
    return res.status(400).json({ message: "Expired" });
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    await PasswordReset.deleteMany({ userId: user._id });
    return res.status(400).json({ message: "Too many attempts. Request a new code." });
  }

  const hash = crypto.createHash("sha256").update(codeString).digest("hex");

  if (hash !== record.otpHash) {
    record.attempts += 1;
    await record.save();
    return res.status(400).json({ message: "Invalid code" });
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  record.resetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  record.attempts = 0;
  await record.save();

  return res.json({ resetToken });
};

export default verifyResetCode;
