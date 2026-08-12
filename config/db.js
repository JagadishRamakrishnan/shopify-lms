import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://jeevasumathi1357:du5mEWypnUfmyLrV@learnmongo.bvr2g.mongodb.net/shopifylms?retryWrites=true&w=majority&appName=learnmongo";

export async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log("MongoDB connected");
    return mongoose.connection;
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    throw error;
  }
}

export default connectDB;
