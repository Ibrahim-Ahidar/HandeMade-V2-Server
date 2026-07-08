import express from "express";
import handleGoogleLogin from "../controllers/googleLoginController.js";

const googleloginRouter = express.Router();

// signup route
googleloginRouter.post("/", handleGoogleLogin);

export default googleloginRouter;