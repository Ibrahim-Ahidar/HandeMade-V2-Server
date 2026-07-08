import Product from "../models/product.js";
import { asyncHandler } from "./errorHandler.js";

export const requireProductOwner = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id).exec();

  if (!product) {
    const err = new Error("Product not found");
    err.status = 404;
    throw err;
  }

  if (!product.seller.equals(req.user.id)) {
    const err = new Error("Not authorized to modify this product");
    err.status = 403;
    throw err;
  }

  req.product = product;
  next();
});
