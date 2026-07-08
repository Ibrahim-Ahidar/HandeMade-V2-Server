import User from "../models/user.js";
import { hashRefreshToken, clearRefreshCookie, clearStoredRefreshTokens } from "../utils/authTokens.js";
import { asyncHandler } from "../middlewares/errorHandler.js";

export const handleLogout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.jwt;

  if (refreshToken) {
    const hashed = hashRefreshToken(refreshToken);
    const user = await User.findOne({
      $or: [{ refreshToken: hashed }, { previousRefreshToken: hashed }],
    })
      .select("_id")
      .exec();

    if (user) {
      await clearStoredRefreshTokens(User, user._id);
    }
  }

  clearRefreshCookie(res);
  res.sendStatus(204);
});
