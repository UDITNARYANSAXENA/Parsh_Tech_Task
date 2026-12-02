import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";
import { getEnv } from "./env.js";

export const uploadAsset = async (file, folder = "pt-clinic") => {
  if (!file) return null;
  const hasCloudinary =
    getEnv("CLOUDINARY_NAME") &&
    getEnv("CLOUDINARY_API_KEY") &&
    getEnv("CLOUDINARY_SECRET_KEY");

  if (hasCloudinary) {
    try {
      const isPdf =
        file.mimetype === "application/pdf" ||
        /\.pdf$/i.test(file.originalname || "");
      const res = await cloudinary.uploader.upload(file.path, {
        resource_type: isPdf ? "raw" : "auto",
        folder,
        use_filename: true,
        unique_filename: true,
      });
      return res.secure_url;
    } catch (err) {
      console.warn(
        "Cloudinary upload failed, falling back to local storage:",
        err.message
      );
    }
  }

  const uploadsDir = path.join(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const safeName = `${Date.now()}-${file.originalname.replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  )}`;
  const dest = path.join(uploadsDir, safeName);
  fs.copyFileSync(file.path, dest);

  const publicBase = getEnv("BACKEND_PUBLIC_URL").replace(/\/+$/, "");
  return publicBase ? `${publicBase}/uploads/${safeName}` : `/uploads/${safeName}`;
};
