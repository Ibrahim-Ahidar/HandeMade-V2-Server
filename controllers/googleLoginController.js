import { OAuth2Client } from "google-auth-library";
import User from "../models/user.js";
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  sendAuthResponse,
  persistRefreshToken,
} from "../utils/authTokens.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export default async function handleGoogleLogin(req, res) {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ error: "Google token is required" });
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const email = payload?.email?.toLowerCase();

    if (!email) {
      return res.status(401).json({ error: "Invalid Google token" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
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
    res.status(401).json({ error: "Invalid Google token" });
  }
}
