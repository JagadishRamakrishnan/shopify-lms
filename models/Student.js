import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
  },
  { timestamps: true }
);

studentSchema.index({ storeId: 1, email: 1 }, { unique: true });

const Student = mongoose.models.Student || mongoose.model("Student", studentSchema);

export default Student;
