import jwt from "jsonwebtoken";
import User from "../models/user.js";

async function attachUser(decoded) {
  let foundUser = null;

  if (decoded.UserInfo?.username) {
    foundUser = await User.findOne({
      username: decoded.UserInfo.username,
    })
      .select("-password -refreshToken")
      .exec();
  } else if (decoded.username) {
    foundUser = await User.findOne({ username: decoded.username })
      .select("-password -refreshToken")
      .exec();
  } else if (decoded.email) {
    foundUser = await User.findOne({
      email: String(decoded.email).toLowerCase(),
    })
      .select("-password -refreshToken")
      .exec();
  }

  if (!foundUser && decoded.id) {
    foundUser = await User.findById(decoded.id)
      .select("-password -refreshToken")
      .exec();
  }

  if (!foundUser) return null;

  return {
    id: String(foundUser._id),
    username: foundUser.username,
    email: foundUser.email,
    role: foundUser.role,
    isSeller: foundUser.isSeller,
    isBanned: foundUser.isBanned,
  };
}

function verifyToken(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
      if (err || !decoded) reject(err);
      else resolve(decoded);
    });
  });
}

export async function optionalAuth(req, res, next) {
  req.user = null;
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = await verifyToken(token);
    req.user = await attachUser(decoded);
  } catch {
    req.user = null;
  }

  next();
}

export const verifyJWT = async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader?.startsWith("Bearer ")) return res.sendStatus(401);

  const token = authHeader.split(" ")[1];

  try {
    const decoded = await verifyToken(token);
    const user = await attachUser(decoded);
    if (!user) return res.sendStatus(401);
    if (user.isBanned) return res.sendStatus(403);
    req.user = user;
    next();
  } catch {
    return res.sendStatus(401);
  }
};
