import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { ObservatoryCursor } from "@/components/motion/ObservatoryCursor";
import { AskCaiConsole } from "@/components/ask/AskCaiConsole";

const schibstedGrotesk = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Centre for Artificial Intelligence | CHRIST (Deemed to be University), Pune Lavasa",
    template: "%s | Centre for AI, CHRIST Lavasa",
  },
  description:
    "Transforming University Education through the responsible use of AI. Explore AI. Experiment. Innovate at CHRIST (Deemed to be University), Pune Lavasa Campus.",
  openGraph: {
    type: "website",
    siteName: "Centre for AI, CHRIST Pune Lavasa",
    title: "Centre for Artificial Intelligence | CHRIST Pune Lavasa",
    description:
      "Explore AI. Experiment. Innovate. Research, workshops, field outreach, and responsible AI education at CHRIST Pune Lavasa.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Centre for Artificial Intelligence | CHRIST Pune Lavasa",
    description:
      "Transforming University Education through the responsible use of AI at CHRIST Pune Lavasa.",
  },
};

export const viewport: Viewport = {
  themeColor: "#00001c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${schibstedGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-night-950 font-sans text-ink-light antialiased">
        <SmoothScrollProvider>
          <ObservatoryCursor />
          <AskCaiConsole />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
