import express from "express";
import forgotPassword from "../controllers/forgotPasswordController.js";
import verifyResetCode from "../controllers/verifyResetCodeController.js";
import resetPassword from "../controllers/resetPasswordController.js";

const router = express.Router();

router.post("/forgot-password", forgotPassword);
router.post("/verify-code", verifyResetCode);
router.post("/reset-password", resetPassword);

export default router;