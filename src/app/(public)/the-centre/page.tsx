import type { Metadata } from "next";
import { CentrePage } from "@/components/site/pages";

export const metadata: Metadata = { title: "Centre" };

export default function Page() {
  return <CentrePage />;
}
