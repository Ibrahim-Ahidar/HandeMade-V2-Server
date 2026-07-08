import mongoose from "mongoose";

const CATEGORIES = [
  "jewelry",
  "pottery",
  "textiles",
  "woodwork",
  "paintings",
  "leather",
  "candles-soaps",
  "glass-art",
  "mixed-materials",
];

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const productSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      enum: CATEGORIES,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
    },
    longDescription: {
      type: String,
      maxlength: 5000,
    },
    images: {
      type: [{ type: String, required: true }],
      validate: [(v) => v.length > 0, "At least one image is required"],
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    tags: [{ type: String, lowercase: true, trim: true }],
    dimensions: String,
    materials: String,
    featured: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["draft", "active", "sold_out", "archived"],
      default: "active",
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, status: 1 });
productSchema.index({ featured: 1, status: 1 });
productSchema.index({ name: "text", description: "text", tags: "text" });

productSchema.pre("save", function setSlug(next) {
  if (!this.slug && this.name) {
    const base = slugify(this.name) || "product";
    const shortId = this._id.toString().slice(-6);
    this.slug = `${base}-${shortId}`;
  }
  next();
});

const Product = mongoose.model("Product", productSchema);

export { CATEGORIES };
export default Product;
