const clean = (val = "") =>
  String(val ?? "")
    .replace(/^['"]+|['"]+$/g, "")
    .trim();

export const ENV = {
  BACKEND_URL: (clean(import.meta.env.VITE_BACKEND_URL) || "http://localhost:4001").replace(
    /\/+$/,
    ""
  ),
  RAZORPAY_KEY_ID: clean(import.meta.env.VITE_RAZORPAY_KEY_ID),
  RAZORPAY_SCRIPT_URL:
    clean(import.meta.env.VITE_RAZORPAY_SCRIPT_URL) ||
    "https://checkout.razorpay.com/v1/checkout.js",
  CURRENCY_SYMBOL: clean(import.meta.env.VITE_CURRENCY_SYMBOL) || "₹",
  VIDEO_PROVIDER: clean(import.meta.env.VITE_VIDEO_PROVIDER) || "mirotalk",
  MIROTALK_URL: (
    clean(import.meta.env.VITE_MIROTALK_URL) || "https://p2p.mirotalk.com/join"
  ).replace(/\/+$/, ""),
  VDONINJA_URL: clean(import.meta.env.VITE_VDONINJA_URL) || "https://vdo.ninja/",
  CLINIC_NAME: clean(import.meta.env.VITE_CLINIC_NAME) || "PT Clinic",
};
