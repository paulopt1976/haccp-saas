import type { NextConfig } from "next";

const root = (process.env.ROOT_DOMAIN ?? "haccp.localhost:3000").split(":")[0];

const nextConfig: NextConfig = {
  // Em desenvolvimento, permite abrir admin.haccp.localhost, cliente.haccp.localhost, etc.
  allowedDevOrigins: [root, `*.${root}`],
  poweredByHeader: false,
  // pdfkit lê os ficheiros das fontes do disco: não o empacotar.
  serverExternalPackages: ["pdfkit"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
      ],
    }];
  },
};

export default nextConfig;
