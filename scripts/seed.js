import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";
import Product from "../models/product.js";
import {
  SEED_SELLERS,
  SEED_BUYER,
  SEED_ADMIN,
  SEED_PRODUCTS,
  withImages,
} from "../utils/seedProducts.js";
import { TEST_PRODUCTS, withTestImages } from "../utils/testProducts.js";

dotenv.config();

const force = process.argv.includes("--force");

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

async function seed() {
  await connectDB();

  if (force) {
    console.log("Clearing products...");
    await Product.deleteMany({});
  }

  const existingCount = await Product.countDocuments();
  if (existingCount > 0 && !force) {
    console.log(
      `${existingCount} products already exist. Run with --force to re-seed.`
    );
    await mongoose.disconnect();
    return;
  }

  console.log("Creating users...");
  const sellerMap = {};

  for (const seller of SEED_SELLERS) {
    const { key, password, ...userData } = seller;
    const user = await upsertUser({ password, ...userData });
    sellerMap[key] = user._id;
    console.log(`  Seller: ${user.email}`);
  }

  const buyer = await upsertUser(SEED_BUYER);
  console.log(`  Buyer: ${buyer.email}`);

  const admin = await upsertUser(SEED_ADMIN);
  console.log(`  Admin: ${admin.email}`);

  console.log("Creating products...");
  const allSeedProducts = [...SEED_PRODUCTS, ...TEST_PRODUCTS];
  const products = allSeedProducts.map((p) => {
    const { sellerKey, ...data } = p;
    const isTest = data.name?.startsWith("[TEST]");
    return {
      ...(isTest ? withTestImages(data) : withImages(data)),
      seller: sellerMap[sellerKey],
    };
  });

  await Product.insertMany(products);
  console.log(`Seeded ${products.length} products.`);

  await mongoose.disconnect();
  console.log("Done.");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
