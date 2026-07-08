import mongoose from "mongoose";

const signupVerificationSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  username: { type: String, required: true },
  passwordHash: { type: String, required: true },
  otpHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  signupToken: { type: String },
});

export default mongoose.model("SignupVerification", signupVerificationSchema);
