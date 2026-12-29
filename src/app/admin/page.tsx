import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");

  const resolved = await searchParams;
  return <AdminDashboard user={user} initialTab={resolved.tab} />;
}
