import type { Metadata } from "next";
import { Barlow_Condensed, Rajdhani, Inter } from "next/font/google";
import "./globals.css";

const display = Barlow_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const raj = Rajdhani({ variable: "--font-raj", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CAI Lavasa — Centre for Artificial Intelligence, CHRIST University Pune",
  description:
    "The Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa. Events, showcase gallery, newsletter, daily AI news and @cai.christlavasa on Instagram.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${raj.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#00001c] text-[#f5f2ea]">{children}</body>
    </html>
  );
}
