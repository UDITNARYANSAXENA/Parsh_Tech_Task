import { v2 as cloudinary } from "cloudinary";
import { getEnv } from "../utils/env.js";

const connectCloudinary = async () => {
  const cloud_name = getEnv("CLOUDINARY_NAME");
  const api_key = getEnv("CLOUDINARY_API_KEY");
  const api_secret = getEnv("CLOUDINARY_SECRET_KEY");

  if (!cloud_name || !api_key || !api_secret) {
    console.warn("Cloudinary env vars not fully configured; using local upload fallback.");
    return;
  }

  cloudinary.config({ cloud_name, api_key, api_secret });
};

export default connectCloudinary;
