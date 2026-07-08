import User from "../models/user.js";
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  verifyRefreshToken,
  findUserByRefreshToken,
  withRefreshLock,
  persistRefreshToken,
} from "../utils/authTokens.js";
import { asyncHandler } from "../middlewares/errorHandler.js";

export const handleRefreshToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.jwt;
  if (!refreshToken) return res.sendStatus(401);

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    return res.sendStatus(403);
  }

  const match = await findUserByRefreshToken(User, refreshToken);
  if (!match) return res.sendStatus(403);

  const { user } = match;

  if (user.isBanned) return res.sendStatus(403);

  if (!decoded?.id || String(user._id) !== String(decoded.id)) {
    return res.sendStatus(403);
  }

  const result = await withRefreshLock(user._id, async () => {
    const latest = await findUserByRefreshToken(User, refreshToken);
    if (!latest) return null;

    if (!decoded?.id || String(latest.user._id) !== String(decoded.id)) {
      return null;
    }

    const accessToken = signAccessToken(latest.user);
    const newRefreshToken = signRefreshToken(latest.user);
    await persistRefreshToken(User, latest.user._id, newRefreshToken, refreshToken);
    return { accessToken, refreshToken: newRefreshToken };
  });

  if (!result) return res.sendStatus(403);

  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, token: result.accessToken });
});
