import mongoose from "mongoose";
import { getEnv } from "../utils/env.js";

let lastDbError = "";

export const getLastDbError = () => lastDbError;

const connectDB = async () => {
  mongoose.connection.on("connected", () => {
    lastDbError = "";
    console.log("Database Connected");
  });
  mongoose.connection.on("error", (err) => {
    lastDbError = err.message;
    console.error("Database Error:", err.message);
  });

  const rawUri = getEnv("MONGODB_URI");
  if (!rawUri) {
    lastDbError = "MONGODB_URI is not set in Render Environment";
    console.error(lastDbError);
    return false;
  }

  const dbName = getEnv("MONGODB_DB_NAME", "prescripto");
  try {
    await mongoose.connect(rawUri, {
      dbName,
      serverSelectionTimeoutMS: 10000,
    });
    lastDbError = "";
    return true;
  } catch (err) {
    // Strip any credentials before exposing diagnostic message
    lastDbError = String(err.message || "Connection failed").replace(
      /\/\/[^@]+@/g,
      "//***@"
    );
    console.error("Database connection failed:", lastDbError);
    return false;
  }
};

export default connectDB;
