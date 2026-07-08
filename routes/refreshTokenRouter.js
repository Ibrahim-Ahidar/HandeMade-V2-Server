import express from "express";
import { handleRefreshToken } from "../controllers/refreshTokenController.js";

const refreshTokenRouter = express.Router();

refreshTokenRouter.get("/", handleRefreshToken);

export default refreshTokenRouter;