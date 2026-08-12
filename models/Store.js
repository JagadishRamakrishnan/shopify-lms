import mongoose from "mongoose";

const storeSchema = new mongoose.Schema(
  {
    shopDomain: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
    },
    accessToken: {
      type: String,
      default: "",
    },
    scope: {
      type: String,
      default: "",
    },
    installed: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Store = mongoose.models.Store || mongoose.model("Store", storeSchema);

export default Store;
