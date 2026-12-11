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
  metadataBase: new URL("https://cai-lavasa.vercel.app"),
  openGraph: {
    title: "CAI Lavasa — Centre for Artificial Intelligence",
    description: "Transforming university education through the responsible use of AI. Excellence and Service.",
    url: "/",
    siteName: "CAI Lavasa",
    locale: "en_IN",
    type: "website",
    images: [{ url: "/photos/cinematic/135.jpg", width: 1600, height: 1067, alt: "VidyalAI awareness session — full hall" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CAI Lavasa — Centre for Artificial Intelligence",
    description: "Transforming university education through the responsible use of AI. Excellence and Service.",
    images: ["/photos/cinematic/135.jpg"],
  },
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
