import Product from "../models/product.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { mapProductsToClient } from "../utils/productMapper.js";
import { ok } from "../utils/apiResponse.js";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatCategory(slug) {
  if (!slug) return "Other";
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function lastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: MONTH_LABELS[d.getMonth()],
    });
  }
  return months;
}

export const getSellerStats = asyncHandler(async (req, res) => {
  const sellerId = req.user.id;

  const products = await Product.find({ seller: sellerId }).lean();
  const activeProducts = products.filter((p) => p.status === "active");

  const topProducts = [...products]
    .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))
    .slice(0, 4)
    .map((p) => ({
      id: String(p._id),
      name: p.name,
      sales: p.soldCount ?? 0,
      revenue: (p.soldCount ?? 0) * p.price,
      target: Math.max((p.soldCount ?? 0) + 5, 10),
      category: formatCategory(p.category),
    }));

  const monthlyData = lastSixMonths().map((m) => ({
    month: m.label,
    sales: 0,
    orders: 0,
  }));

  const stats = {
    totalSales: 0,
    totalOrders: 0,
    totalProducts: activeProducts.length,
    totalRevenue: 0,
    views: 0,
    conversion: 0,
    monthlyGrowth: 0,
    weeklyGrowth: 0,
    monthlyData,
    topProducts,
    recentOrders: [],
  };

  ok(res, stats);
});

export const getSellerProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ seller: req.user.id })
    .populate({ path: "seller", select: "username profilePicture shop" })
    .sort({ createdAt: -1 })
    .exec();

  ok(res, { products: mapProductsToClient(products) });
});

export const getSellerOrders = asyncHandler(async (req, res) => {
  // Orders ship in Phase B3 — return empty until Order model exists
  ok(res, { orders: [] });
});

export const updateSellerOrderStatus = asyncHandler(async (req, res) => {
  const err = new Error("Order management available after checkout (Phase B3)");
  err.status = 501;
  throw err;
});
