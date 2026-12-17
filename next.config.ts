import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Явно фиксируем корень проекта (вне /var/www лежит чужой package-lock.json,
    // который Turbopack иначе мог бы принять за корень workspace).
    root: process.cwd(),
  },
};

export default nextConfig;
