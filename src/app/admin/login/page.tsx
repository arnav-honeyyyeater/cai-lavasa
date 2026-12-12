import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentAdmin();
  if (user) redirect("/admin");

  return <AdminLoginForm showDevHint={process.env.NODE_ENV !== "production"} />;
}
