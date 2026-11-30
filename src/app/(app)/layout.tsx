import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col bg-[#000000]">
      <Sidebar user={user} logoutAction={logoutAction} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-24 sm:px-8">
        {children}
      </main>
      <footer className="no-print border-t border-white/8 bg-[#000000] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-8">
          <p className="caption-5 text-zinc-500">
            VRAP · Vendor Risk Assessment Portal · Demonstration environment with human approval controls
          </p>
          <div className="flex items-center gap-4">
            <Link href="/roadmap" className="caption-4 text-zinc-400 transition-colors duration-300 hover:text-zinc-100">
              System status
            </Link>
            <Link href="/reports" className="caption-4 text-zinc-400 transition-colors duration-300 hover:text-zinc-100">
              Governance reports
            </Link>
            <span className="caption-5 text-zinc-600">Privacy &amp; Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
