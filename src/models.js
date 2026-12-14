import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: "" },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },

    // ✅ FIXED: unique সরানো — একই নামে একাধিক product allow
    slug: { type: String, required: true },

    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    cost: { type: Number, default: 0, min: 0 },
    compareAtPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 90 },
    category: { type: String, default: "Clothing" },
    images: [String],
    sizes: [String],
    colors: [String],

    sizeStock: {
      type: Map,
      of: Number,
      default: () => new Map(),
    },
    stock: { type: Number, default: 0 },

    // ✅ ২টা zone-এর per-product delivery charge
    // 0 দিলে global default use হবে
    deliveryCharges: {
      dhaka: { type: Number, default: 0, min: 0 },
      outside: { type: Number, default: 0, min: 0 },
    },

    // ✅ Legacy single deliveryCharge (backward compat)
    deliveryCharge: { type: Number, default: 0, min: 0 },

    sku: String,
    material: String,
    gsm: String,
    tags: [String],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ✅ Non-unique index — slug দিয়ে fast lookup, কিন্তু duplicate allow
productSchema.index({ slug: 1 });

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, required: true, maxlength: 1200 },
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    customerName: String,
    phone: { type: String, index: true },
    email: String,
    address: String,
    city: String,
    items: [
      {
        product: mongoose.Schema.Types.ObjectId,
        title: String,
        image: String,
        price: Number,
        quantity: Number,
        size: String,
      },
    ],
    subtotal: Number,
    deliveryCharge: Number,

    // ✅ নতুন: অ্যাডমিন ম্যানুয়াল ডিসকাউন্ট
    discountType: {
      type: String,
      enum: ["none", "fixed", "percent"],
      default: "none",
    },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    discountNote: { type: String, default: "" },

    // ✅ ২টা zone
    deliveryZone: {
      type: String,
      enum: ["dhaka", "outside"],
      default: "dhaka",
    },

    total: Number,
    paymentMethod: { type: String, enum: ["cod", "bkash", "nagad", "rocket"] },
    paymentNumber: { type: String, default: "01933200699" },
    transactionId: { type: String, default: "" },
    paymentScreenshot: { type: String, default: "" },
    paymentStatus: {
      type: String,
      enum: ["not_required", "pending_verification", "verified", "rejected"],
      default: "not_required",
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending",
    },
  },
  { timestamps: true },
);

const bannerSchema = new mongoose.Schema(
  {
    title: String,
    subtitle: String,
    imageUrl: { type: String, required: true },
    buttonText: { type: String, default: "Shop now" },
    buttonLink: { type: String, default: "/products" },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// ============================================================
// ✅ Settings — global delivery charges (২টা zone)
// ============================================================
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, required: true },
    globalDeliveryCharge: { type: Number, default: 80, min: 0 }, // legacy
    deliveryCharges: {
      dhaka: { type: Number, default: 60, min: 0 },
      outside: { type: Number, default: 130, min: 0 },
    },
  },
  { timestamps: true },
);

// ============================================================
// ✅ Homepage Sections — অ্যাডমিন প্যানেল থেকে হোমপেজ কন্ট্রোল
// ============================================================
const homepageSectionSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, required: true },
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    eyebrow: { type: String, default: "" },
    // "manual" = admin-selected products, "auto" = filter-based
    mode: {
      type: String,
      enum: ["manual", "auto", "newest", "bestseller", "discounted"],
      default: "auto",
    },
    // Auto mode-এর জন্য
    category: { type: String, default: "" },
    limit: { type: Number, default: 8, min: 1, max: 40 },
    // Manual mode-এর জন্য ordered product IDs
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    layout: { type: String, enum: ["grid", "horizontal"], default: "grid" },
    bannerImageUrl: { type: String, default: "" },
    bannerLink: { type: String, default: "/products" },
    bannerAlt: { type: String, default: "" },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);
export const Product = mongoose.model("Product", productSchema);
export const Review = mongoose.model("Review", reviewSchema);
export const Order = mongoose.model("Order", orderSchema);
export const Banner = mongoose.model("Banner", bannerSchema);
export const Settings = mongoose.model("Settings", settingsSchema);
export const HomepageSection = mongoose.model(
  "HomepageSection",
  homepageSectionSchema,
);
