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
    content: { type: String, required: true, maxlength: 100000 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.models.StorePage ||
  mongoose.model("StorePage", storePageSchema);
