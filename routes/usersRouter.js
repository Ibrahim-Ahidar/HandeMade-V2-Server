import express from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { validateObjectId } from "../middlewares/validateObjectId.js";
import { writeLimiter } from "../config/security.js";
import {
  getMe,
  updateMe,
  becomeSeller,
  getShop,
} from "../controllers/userController.js";

const usersRouter = express.Router();

usersRouter.get("/me", verifyJWT, getMe);
usersRouter.patch("/me", verifyJWT, writeLimiter, updateMe);
usersRouter.post("/become-seller", verifyJWT, writeLimiter, becomeSeller);
usersRouter.get("/:id/shop", validateObjectId(), getShop);

export default usersRouter;
