import express from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { requireSeller } from "../middlewares/requireSeller.js";
import {
  getSellerStats,
  getSellerProducts,
  getSellerOrders,
  updateSellerOrderStatus,
} from "../controllers/sellerController.js";

const sellerRouter = express.Router();

sellerRouter.use(verifyJWT, requireSeller);

sellerRouter.get("/stats", getSellerStats);
sellerRouter.get("/products", getSellerProducts);
sellerRouter.get("/orders", getSellerOrders);
sellerRouter.patch("/orders/:orderId/status", updateSellerOrderStatus);

export default sellerRouter;
