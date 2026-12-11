import type { Metadata } from "next";
import { VisitPage } from "@/components/site/pages";

export const metadata: Metadata = { title: "Visit" };

export default function Page() {
  return <VisitPage />;
}
