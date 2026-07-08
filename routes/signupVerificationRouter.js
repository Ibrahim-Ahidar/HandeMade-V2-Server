import express from "express";
import verifySignupCode from "../controllers/verifySignupCodeController.js";

const router = express.Router();

router.post("/verify-signup-code", verifySignupCode);

export default router;
