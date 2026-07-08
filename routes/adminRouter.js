import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { validateObjectId } from "../middlewares/validateObjectId.js";
import { writeLimiter } from "../config/security.js";
import {
  getAdminStats,
  listAdminUsers,
  listAdminProducts,
  updateAdminUser,
  deleteAdminUser,
  updateAdminProduct,
  archiveAdminProduct,
  deleteAdminProduct,
} from "../controllers/adminController.js";

const adminRouter = Router();

adminRouter.use(verifyJWT, requireAdmin);

adminRouter.get("/stats", getAdminStats);
adminRouter.get("/users", listAdminUsers);
adminRouter.get("/products", listAdminProducts);
adminRouter.patch("/users/:id", validateObjectId(), writeLimiter, updateAdminUser);
adminRouter.delete("/users/:id", validateObjectId(), writeLimiter, deleteAdminUser);
adminRouter.patch("/products/:id", validateObjectId(), writeLimiter, updateAdminProduct);
adminRouter.delete("/products/:id/archive", validateObjectId(), writeLimiter, archiveAdminProduct);
adminRouter.delete("/products/:id", validateObjectId(), writeLimiter, deleteAdminProduct);

export default adminRouter;
