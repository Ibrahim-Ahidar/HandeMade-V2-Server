import express from "express";
import handleGoogleSignup from "../controllers/googleSignupController.js";

const SignupGoogleRouter = express.Router();

// signup route
SignupGoogleRouter.post("/", handleGoogleSignup);

export default SignupGoogleRouter;