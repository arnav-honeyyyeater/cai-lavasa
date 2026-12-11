import type { Metadata } from "next";
import { HomePage } from "@/components/site/home";

export const metadata: Metadata = {
  title: "CAI Lavasa — Centre for Artificial Intelligence, CHRIST University Pune",
  description: "The Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa. Transforming university education through the responsible use of AI. Excellence and Service.",
};

export default function Page() {
  return <HomePage />;
}
