import type { NextConfig } from "next";

const root = (process.env.ROOT_DOMAIN ?? "haccp.localhost:3000").split(":")[0];

const nextConfig: NextConfig = {
  // Em desenvolvimento, permite abrir admin.haccp.localhost, cliente.haccp.localhost, etc.
  allowedDevOrigins: [root, `*.${root}`],
};

export default nextConfig;
