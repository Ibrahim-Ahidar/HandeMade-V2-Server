import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";
import Product from "../models/product.js";
import { SEED_SELLERS } from "../utils/seedProducts.js";
import { TEST_PRODUCTS, withTestImages } from "../utils/testProducts.js";

dotenv.config();

async function upsertUser({ email, username, password, ...rest }) {
  const hashedPwd = await bcrypt.hash(password, 10);
  return User.findOneAndUpdate(
    { email },
    {
      $set: {
        username,
        password: hashedPwd,
        ...rest,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function seedTest() {
  await connectDB();

  console.log("Ensuring seed sellers exist...");
  const sellerMap = {};
  for (const seller of SEED_SELLERS) {
    const { key, password, ...userData } = seller;
    const user = await upsertUser({ password, ...userData });
    sellerMap[key] = user._id;
  }

  let created = 0;
  let skipped = 0;
  const toInsert = [];

  console.log("Upserting [TEST] products...");
  for (const entry of TEST_PRODUCTS) {
    const { sellerKey, ...data } = entry;
    const exists = await Product.findOne({ name: data.name });
    if (exists) {
      skipped += 1;
      continue;
    }

    toInsert.push({
      ...withTestImages(data),
      seller: sellerMap[sellerKey],
    });
    console.log(`  + ${data.name}`);
  }

  if (toInsert.length > 0) {
    await Product.insertMany(toInsert);
    created = toInsert.length;
  }

  console.log(`Done. Created ${created}, skipped ${skipped} (already present).`);
  await mongoose.disconnect();
}

seedTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
