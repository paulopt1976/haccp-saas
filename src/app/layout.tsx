import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HACCP · Registos de autocontrolo",
  description: "Registos HACCP para restauração",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
