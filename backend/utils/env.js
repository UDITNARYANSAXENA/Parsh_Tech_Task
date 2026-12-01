export const cleanEnv = (val = "") =>
  String(val ?? "")
    .replace(/^['"]+|['"]+$/g, "")
    .trim();

export const getEnv = (key, fallback = "") => {
  const raw = process.env[key];
  const cleaned = cleanEnv(raw);
  return cleaned || fallback;
};

export const getCorsOrigins = () => {
  const raw = getEnv("CORS_ORIGINS", "*");
  if (!raw || raw === "*") return "*";
  const list = raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return list.length > 0 ? list : "*";
};
