import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "CampusHub — Student Study & Assignment Manager",
  description:
    "Unified courses, assignments, deadlines, study notes, and an OpenRouter AI Study Assistant grounded in live Supabase data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
