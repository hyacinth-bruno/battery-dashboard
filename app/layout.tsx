import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BMW HV Storage Monitor",
  description: "Real-time high-voltage battery pack telemetry dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
