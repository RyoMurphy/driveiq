import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { GarageProvider } from "@/components/garage-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DriveIQ — Smart Vehicle Tracker, TCO & AI Assistant",
  description:
    "Platform manajemen garasi modern untuk melacak konsumsi BBM/EV, prediksi servis berkala, simulasi Break-Even EV vs Bensin, dan analisis AI.",
};

export const viewport: Viewport = {
  themeColor: "#090d16",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <GarageProvider>{children}</GarageProvider>
      </body>
    </html>
  );
}
