import type { Metadata } from "next";
import { CollaborationsPage } from "@/components/site/pages";

export const metadata: Metadata = { title: "Collaborations" };

export default function Page() {
  return <CollaborationsPage />;
}
