import mongoose from "mongoose";

const storePageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[a-z0-9-]+$/,
    },
    content: { type: String, default: "" }, // HTML Content (required সরানো হয়েছে যাতে খালি সেভ করা যায়)
    customCss: { type: String, default: "" }, // ✅ নতুন: কাস্টম CSS
    published: { type: Boolean, default: true },
    showInNav: { type: Boolean, default: true }, // ✅ নতুন: নেভবারে দেখাবে কিনা
    navOrder: { type: Number, default: 0 }, // ✅ নতুন: নেভবারে সিরিয়াল
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.models.StorePage ||
  mongoose.model("StorePage", storePageSchema);
