import Link from "next/link";
import { ShieldWarning, ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-screen flex-col items-center justify-center bg-[#000000] px-6 py-16">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#1f1f1f] text-teal-400">
          <ShieldWarning size={24} weight="duotone" />
        </div>
        <p className="caption-3 mt-6 uppercase tracking-widest text-teal-400">404</p>
        <h1 className="heading-4 mt-2 text-zinc-100">Page not found</h1>
        <p className="body-6 mt-3 text-zinc-400">
          The requested record or route does not exist in this workspace.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn btn-primary button-sm">
            <ArrowLeft size={16} weight="bold" />
            Return to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
