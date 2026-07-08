import bcrypt from "bcrypt";
import User from "../models/user.js";
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  sendAuthResponse,
  persistRefreshToken,
} from "../utils/authTokens.js";
import { normalizeEmail } from "../utils/validators.js";

const INVALID_CREDENTIALS = "Invalid email or password";

export const handleLogin = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email }).exec();

    if (!user || !user.password) {
      return res.status(401).json({ message: INVALID_CREDENTIALS });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: INVALID_CREDENTIALS });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: "This account has been suspended" });
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await persistRefreshToken(User, user._id, refreshToken);

    setRefreshCookie(res, refreshToken);

    return sendAuthResponse(res, 200, user, accessToken);
  } catch {
    return res.status(500).json({ message: "Unable to sign in" });
  }
};
