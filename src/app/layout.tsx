import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "School Tracker",
  description: "A local-first school tracking calendar for one student and one laptop."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}