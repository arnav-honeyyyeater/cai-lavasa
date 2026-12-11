import type { Metadata } from "next";
import { EducationPage } from "@/components/site/pages";

export const metadata: Metadata = { title: "Education" };

export default function Page() {
  return <EducationPage />;
}
