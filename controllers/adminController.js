import User from "../models/user.js";
import Product from "../models/product.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { mapUserToClient } from "../utils/userMapper.js";
import { mapProductToClient, mapProductsToClient } from "../utils/productMapper.js";
import { ok } from "../utils/apiResponse.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { isValidObjectId } from "../utils/validators.js";
import { clearStoredRefreshTokens } from "../utils/authTokens.js";

const SELLER_POPULATE = {
  path: "seller",
  select: "username email profilePicture shop",
};

function parsePageLimit(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function assertNotSelf(req, targetId, action) {
  if (String(targetId) === req.user.id) {
    const err = new Error(`You cannot ${action} your own account`);
    err.status = 400;
    throw err;
  }
}

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [totalUsers, totalSellers, totalProducts, activeProducts, archivedProducts, bannedUsers] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isSeller: true }),
      Product.countDocuments(),
      Product.countDocuments({ status: "active" }),
      Product.countDocuments({ status: "archived" }),
      User.countDocuments({ isBanned: true }),
    ]);

  ok(res, {
    stats: {
      totalUsers,
      totalSellers,
      totalBuyers: totalUsers - totalSellers,
      totalProducts,
      activeProducts,
      archivedProducts,
      bannedUsers,
    },
  });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePageLimit(req.query);
  const { q, role, isSeller, isBanned } = req.query;
  const query = {};

  if (role === "admin" || role === "user") query.role = role;
  if (isSeller === "true") query.isSeller = true;
  if (isSeller === "false") query.isSeller = false;
  if (isBanned === "true") query.isBanned = true;
  if (isBanned === "false") query.isBanned = false;

  if (q?.trim()) {
    const pattern = escapeRegex(q.trim());
    query.$or = [
      { username: { $regex: pattern, $options: "i" } },
      { email: { $regex: pattern, $options: "i" } },
      { "shop.name": { $regex: pattern, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select("-password -refreshToken -previousRefreshToken -previousRefreshTokenAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),
    User.countDocuments(query),
  ]);

  ok(res, {
    users: users.map(mapUserToClient),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePageLimit(req.query);
  const { q, status, category } = req.query;
  const query = {};

  if (status) query.status = status;
  if (category) query.category = category;

  if (q?.trim()) {
    const pattern = escapeRegex(q.trim());
    query.$or = [
      { name: { $regex: pattern, $options: "i" } },
      { description: { $regex: pattern, $options: "i" } },
      { tags: { $regex: pattern, $options: "i" } },
    ];
  }

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate(SELLER_POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec(),
    Product.countDocuments(query),
  ]);

  ok(res, {
    products: mapProductsToClient(products),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid user ID");
    err.status = 400;
    throw err;
  }

  assertNotSelf(req, id, "modify");

  const target = await User.findById(id).exec();
  if (!target) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  if (target.role === "admin" && req.user.id !== String(target._id)) {
    const err = new Error("Other admin accounts cannot be modified");
    err.status = 403;
    throw err;
  }

  const updates = {};
  if (req.body.role === "admin" || req.body.role === "user") {
    updates.role = req.body.role;
  }
  if (req.body.isSeller === true || req.body.isSeller === false) {
    updates.isSeller = req.body.isSeller;
  }
  if (req.body.isBanned === true || req.body.isBanned === false) {
    updates.isBanned = req.body.isBanned;
  }

  if (Object.keys(updates).length === 0) {
    const err = new Error("No valid fields to update");
    err.status = 400;
    throw err;
  }

  const user = await User.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true })
    .select("-password -refreshToken")
    .exec();

  if (updates.isBanned === true) {
    await clearStoredRefreshTokens(User, id);
  }

  ok(res, { user: mapUserToClient(user) });
});

export const deleteAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid user ID");
    err.status = 400;
    throw err;
  }

  assertNotSelf(req, id, "delete");

  const target = await User.findById(id).exec();
  if (!target) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  if (target.role === "admin") {
    const err = new Error("Admin accounts cannot be deleted");
    err.status = 403;
    throw err;
  }

  await Product.deleteMany({ seller: target._id });
  await User.findByIdAndDelete(target._id);

  ok(res, { message: "User and their listings deleted" });
});

export const updateAdminProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid product ID");
    err.status = 400;
    throw err;
  }

  const product = await Product.findById(id).exec();
  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  const allowedStatus = ["active", "archived", "draft", "sold_out"];
  if (req.body.status !== undefined) {
    if (!allowedStatus.includes(req.body.status)) {
      const err = new Error("Invalid status");
      err.status = 400;
      throw err;
    }
    product.status = req.body.status;
  }

  if (req.body.featured !== undefined) {
    product.featured = req.body.featured === true || req.body.featured === "true";
  }

  if (req.body.stock !== undefined) {
    const stock = Number(req.body.stock);
    if (Number.isNaN(stock) || stock < 0) {
      const err = new Error("Invalid stock value");
      err.status = 400;
      throw err;
    }
    product.stock = stock;
  }

  await product.save();
  await product.populate(SELLER_POPULATE);

  ok(res, { product: mapProductToClient(product) });
});

export const archiveAdminProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid product ID");
    err.status = 400;
    throw err;
  }

  const product = await Product.findById(id).exec();
  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  product.status = "archived";
  await product.save();

  ok(res, { message: "Product banned (archived)" });
});

export const deleteAdminProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    const err = new Error("Invalid product ID");
    err.status = 400;
    throw err;
  }

  const product = await Product.findByIdAndDelete(id).exec();
  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  ok(res, { message: "Product permanently deleted" });
});
