import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

export const uploadAsset = async (file, folder = "pt-clinic") => {
  if (!file) return null;
  const hasCloudinary =
    process.env.CLOUDINARY_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_SECRET_KEY;

  if (hasCloudinary) {
    try {
      const res = await cloudinary.uploader.upload(file.path, {
        resource_type: "auto",
        folder,
      });
      return res.secure_url;
    } catch (err) {
      console.warn("Cloudinary upload failed, falling back to local storage:", err.message);
    }
  }

  // Local fallback so uploads still work even if user hasn't swapped Cloudinary keys yet
  const uploadsDir = path.join(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const dest = path.join(uploadsDir, safeName);
  fs.copyFileSync(file.path, dest);
  return `/uploads/${safeName}`;
};
