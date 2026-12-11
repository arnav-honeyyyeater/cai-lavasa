import type { Metadata } from "next";
import { CentreProvider } from "@/components/site/provider";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: {
    default: "CAI Lavasa — Centre for Artificial Intelligence, CHRIST University Pune",
    template: "%s · CAI Lavasa",
  },
  description: "The Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa. Responsible AI in university education. Excellence and Service.",
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <CentreProvider>
      <Shell>{children}</Shell>
    </CentreProvider>
  );
}
