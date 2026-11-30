import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentSphere",
  description: "Multi-tenant AI agent automation",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
