import { OAuth2Client } from "google-auth-library";
import User from "../models/user.js";
import { uniqueUsername } from "../utils/sanitizeUsername.js";
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  sendAuthResponse,
  persistRefreshToken,
} from "../utils/authTokens.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const handleGoogleSignup = async (req, res) => {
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
    const { name } = payload;

    if (!email) {
      return res.status(401).json({ error: "Invalid Google token" });
    }

    let user = await User.findOne({ email });

    if (!user) {
      const username = await uniqueUsername(name, User);
      try {
        user = await User.create({ email, username });
      } catch {
        return res.status(500).json({ error: "Unable to create account" });
      }
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await persistRefreshToken(User, user._id, refreshToken);

    setRefreshCookie(res, refreshToken);

    return sendAuthResponse(res, 200, user, accessToken);
  } catch {
    res.status(401).json({ error: "Invalid Google token" });
  }
};

export default handleGoogleSignup;
