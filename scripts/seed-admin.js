import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";
import { SEED_ADMIN } from "../utils/seedProducts.js";

dotenv.config();

async function seedAdmin() {
  await connectDB();

  const hashedPwd = await bcrypt.hash(SEED_ADMIN.password, 10);
  const admin = await User.findOneAndUpdate(
    { email: SEED_ADMIN.email },
    {
      $set: {
        username: SEED_ADMIN.username,
        password: hashedPwd,
        role: "admin",
        isSeller: SEED_ADMIN.isSeller ?? false,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`Admin ready: ${admin.email} / ${SEED_ADMIN.password}`);
  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
