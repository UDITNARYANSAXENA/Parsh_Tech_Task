import mongoose from "mongoose";
import { getEnv } from "../utils/env.js";

const connectDB = async () => {
  mongoose.connection.on("connected", () => console.log("Database Connected"));
  mongoose.connection.on("error", (err) =>
    console.error("Database Error:", err.message)
  );

  const rawUri = getEnv("MONGODB_URI");
  if (!rawUri) {
    console.error("MONGODB_URI is missing in environment variables");
    return false;
  }

  const dbName = getEnv("MONGODB_DB_NAME", "prescripto");
  try {
    await mongoose.connect(rawUri, {
      dbName,
      serverSelectionTimeoutMS: 10000,
    });
    return true;
  } catch (err) {
    console.error("Database connection failed:", err.message);
    return false;
  }
};

export default connectDB;
