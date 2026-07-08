import User from "../models/user.js";
import Product from "../models/product.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { mapUserToClient } from "../utils/userMapper.js";
import { mapProductsToClient } from "../utils/productMapper.js";
import { ok } from "../utils/apiResponse.js";
import { sanitizeString, isSafeHttpUrl } from "../utils/validators.js";
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select("-password -refreshToken")
    .exec();

  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  ok(res, { user: mapUserToClient(user) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { profilePicture, shop } = req.body;
  const updates = {};

  if (profilePicture !== undefined) {
    const pic = sanitizeString(profilePicture, 2048);
    if (pic && !isSafeHttpUrl(pic)) {
      const err = new Error("Profile picture must be a valid URL");
      err.status = 400;
      throw err;
    }
    updates.profilePicture = pic;
  }

  if (shop) {
    if (shop.name !== undefined) updates["shop.name"] = sanitizeString(shop.name, 80);
    if (shop.bio !== undefined) updates["shop.bio"] = sanitizeString(shop.bio, 2000);
    if (shop.location !== undefined) updates["shop.location"] = sanitizeString(shop.location, 120);
  }
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select("-password -refreshToken")
    .exec();

  ok(res, { user: mapUserToClient(user) });
});

export const becomeSeller = asyncHandler(async (req, res) => {
  const shopName = sanitizeString(req.body.shopName, 80);
  const bio = sanitizeString(req.body.bio, 2000);
  const location = sanitizeString(req.body.location, 120);

  const updates = { isSeller: true };
  if (shopName) updates["shop.name"] = shopName;
  if (bio) updates["shop.bio"] = bio;
  if (location) updates["shop.location"] = location;
  const user = await User.findById(req.user.id).exec();
  if (!user.shop?.name && !shopName) {
    updates["shop.name"] = user.username;
  }

  const updated = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select("-password -refreshToken")
    .exec();

  ok(res, { user: mapUserToClient(updated) });
});

export const getShop = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select("-password -refreshToken")
    .exec();

  if (!user) {
    const err = new Error("Artisan not found");
    err.status = 404;
    throw err;
  }

  const products = await Product.find({
    seller: user._id,
    status: "active",
  })
    .populate({ path: "seller", select: "username profilePicture shop" })
    .sort({ featured: -1, createdAt: -1 })
    .exec();

  ok(res, {
    artisan: mapUserToClient(user),
    products: mapProductsToClient(products),
  });
});
