import Product, { CATEGORIES } from "../models/product.js";
import User from "../models/user.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { mapProductToClient, mapProductsToClient } from "../utils/productMapper.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { parseTags } from "../utils/parseTags.js";
import { isValidObjectId, isSafeHttpUrl } from "../utils/validators.js";
import {
  isCloudinaryConfigured,
  uploadBuffersToCloudinary,
} from "../config/cloudinary.js";
import { created, ok } from "../utils/apiResponse.js";

const SELLER_POPULATE = {
  path: "seller",
  select: "username profilePicture shop",
};

const VALID_CATEGORIES = CATEGORIES;

function buildSort(sort) {
  switch (sort) {
    case "price_asc":
      return { price: 1 };
    case "price_desc":
      return { price: -1 };
    case "newest":
      return { createdAt: -1 };
    case "rating":
      return { rating: -1, reviewCount: -1 };
    case "featured":
    default:
      return { featured: -1, createdAt: -1 };
  }
}

export const listProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    minPrice,
    maxPrice,
    sort = "featured",
    featured,
    page = "1",
    limit = "20",
    sellerId,
  } = req.query;

  const query = { status: "active" };

  if (category) {
    if (!VALID_CATEGORIES.includes(category)) {
      const err = new Error("Invalid category");
      err.status = 400;
      throw err;
    }
    query.category = category;
  }
  if (featured === "true") query.featured = true;
  if (sellerId) {
    if (!isValidObjectId(sellerId)) {
      const err = new Error("Invalid seller ID");
      err.status = 400;
      throw err;
    }
    query.seller = sellerId;
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  if (q?.trim()) {
    const pattern = escapeRegex(q.trim());
    query.$or = [
      { name: { $regex: pattern, $options: "i" } },
      { description: { $regex: pattern, $options: "i" } },
      { tags: { $regex: pattern, $options: "i" } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate(SELLER_POPULATE)
      .sort(buildSort(sort))
      .skip(skip)
      .limit(limitNum)
      .exec(),
    Product.countDocuments(query),
  ]);

  res.json({
    products: mapProductsToClient(products),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    status: "active",
  })
    .populate(SELLER_POPULATE)
    .exec();

  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  res.json({ product: mapProductToClient(product) });
});

async function resolveImageUrls(req, sellerId) {
  const files = req.files ?? [];

  if (files.length > 0) {
    if (!isCloudinaryConfigured()) {
      return files.map(
        (f) => `data:${f.mimetype};base64,${f.buffer.toString("base64")}`
      );
    }
    const buffers = files.map((f) => f.buffer);
    return uploadBuffersToCloudinary(buffers, sellerId);
  }

  let urls = req.body.images;
  if (typeof urls === "string") {
    try {
      urls = JSON.parse(urls);
    } catch {
      urls = urls.split(",").map((u) => u.trim());
    }
  }

  if (Array.isArray(urls) && urls.length > 0) {
    const filtered = urls.filter(Boolean);
    const unsafe = filtered.find((u) => !isSafeHttpUrl(u));
    if (unsafe) {
      const err = new Error("Image URLs must use http(s) or data:image");
      err.status = 400;
      throw err;
    }
    return filtered;
  }

  const err = new Error("At least one product image is required");
  err.status = 400;
  throw err;
}

async function ensureSeller(userId) {
  const user = await User.findById(userId).exec();
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  if (!user.isSeller) {
    user.isSeller = true;
    if (!user.shop?.name) {
      user.shop = { ...user.shop, name: user.username };
    }
    await user.save();
  }
  return user;
}

export const createProduct = asyncHandler(async (req, res) => {
  await ensureSeller(req.user.id);

  const {
    name,
    description,
    longDescription,
    price,
    originalPrice,
    category,
    stock,
    dimensions,
    materials,
    featured,
  } = req.body;

  if (!name?.trim()) {
    const err = new Error("Product name is required");
    err.status = 400;
    throw err;
  }
  if (!description?.trim()) {
    const err = new Error("Description is required");
    err.status = 400;
    throw err;
  }
  if (!category) {
    const err = new Error("Category is required");
    err.status = 400;
    throw err;
  }
  if (!VALID_CATEGORIES.includes(category)) {
    const err = new Error("Invalid category");
    err.status = 400;
    throw err;
  }
  if (price === undefined || Number(price) < 0) {
    const err = new Error("Valid price is required");
    err.status = 400;
    throw err;
  }

  const images = await resolveImageUrls(req, req.user.id);

  const product = await Product.create({
    seller: req.user.id,
    name: name.trim(),
    description: description.trim(),
    longDescription: longDescription?.trim(),
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : undefined,
    category,
    stock: stock !== undefined ? Number(stock) : 1,
    tags: parseTags(req.body.tags),
    dimensions: dimensions?.trim(),
    materials: materials?.trim(),
    images,
    featured: featured === "true" || featured === true,
    status: "active",
  });

  await product.populate(SELLER_POPULATE);
  created(res, { product: mapProductToClient(product) });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = req.product;
  const updates = {};

  const fields = [
    "name",
    "description",
    "longDescription",
    "category",
    "dimensions",
    "materials",
    "status",
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates[field] =
        typeof req.body[field] === "string"
          ? req.body[field].trim()
          : req.body[field];
    }
  }

  if (updates.category && !VALID_CATEGORIES.includes(updates.category)) {
    const err = new Error("Invalid category");
    err.status = 400;
    throw err;
  }

  if (req.body.price !== undefined) updates.price = Number(req.body.price);
  if (req.body.originalPrice !== undefined) {
    updates.originalPrice = req.body.originalPrice
      ? Number(req.body.originalPrice)
      : undefined;
  }
  if (req.body.stock !== undefined) updates.stock = Number(req.body.stock);
  if (req.body.tags !== undefined) updates.tags = parseTags(req.body.tags);
  if (req.body.featured !== undefined) {
    updates.featured = req.body.featured === "true" || req.body.featured === true;
  }

  if ((req.files?.length ?? 0) > 0 || req.body.images) {
    updates.images = await resolveImageUrls(req, req.user.id);
  }

  Object.assign(product, updates);
  await product.save();
  await product.populate(SELLER_POPULATE);

  ok(res, { product: mapProductToClient(product) });
});

export const patchProductStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ["active", "archived", "draft", "sold_out"];

  if (!allowed.includes(status)) {
    const err = new Error("Invalid status");
    err.status = 400;
    throw err;
  }

  req.product.status = status;
  await req.product.save();
  await req.product.populate(SELLER_POPULATE);

  ok(res, { product: mapProductToClient(req.product) });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  req.product.status = "archived";
  await req.product.save();

  ok(res, { message: "Product archived" });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    slug: req.params.slug,
    status: "active",
  })
    .populate(SELLER_POPULATE)
    .exec();

  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  res.json({ product: mapProductToClient(product) });
});
