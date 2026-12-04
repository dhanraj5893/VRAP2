import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <Sidebar user={user} logoutAction={logoutAction} />
      <main className="mx-auto min-h-screen max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
