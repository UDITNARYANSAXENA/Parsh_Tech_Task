import mongoose from "mongoose";
import { getEnv } from "../utils/env.js";

const connectDB = async () => {
  mongoose.connection.on("connected", () => console.log("Database Connected"));

  const rawUri = getEnv("MONGODB_URI");
  if (!rawUri) {
    throw new Error("MONGODB_URI is missing in backend/.env");
  }

  const dbName = getEnv("MONGODB_DB_NAME", "prescripto");
  await mongoose.connect(rawUri, { dbName });
};

export default connectDB;
