import express from "express";
import { optionalAuth, verifyJWT } from "../middlewares/verifyJWT.js";
import { requireProductOwner } from "../middlewares/requireProductOwner.js";
import { validateObjectId } from "../middlewares/validateObjectId.js";
import { writeLimiter } from "../config/security.js";
import { productUpload } from "../config/cloudinary.js";
import {
  listProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  patchProductStatus,
  deleteProduct,
} from "../controllers/productController.js";

const productsRouter = express.Router();

const uploadImages = productUpload.array("images", 5);

function handleUpload(req, res, next) {
  uploadImages(req, res, (err) => {
    if (err) {
      err.status = 400;
      return next(err);
    }
    next();
  });
}

productsRouter.get("/", optionalAuth, listProducts);
productsRouter.get("/slug/:slug", optionalAuth, getProductBySlug);

productsRouter.post("/", verifyJWT, writeLimiter, handleUpload, createProduct);
productsRouter.put("/:id", verifyJWT, validateObjectId(), requireProductOwner, writeLimiter, handleUpload, updateProduct);
productsRouter.patch("/:id/status", verifyJWT, validateObjectId(), requireProductOwner, patchProductStatus);
productsRouter.delete("/:id", verifyJWT, validateObjectId(), requireProductOwner, deleteProduct);

productsRouter.get("/:id", optionalAuth, validateObjectId(), getProductById);

export default productsRouter;
