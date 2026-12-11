import type { Metadata } from "next";
import { ObjectivesPage } from "@/components/site/pages";

export const metadata: Metadata = { title: "Objectives" };

export default function Page() {
  return <ObjectivesPage />;
}
