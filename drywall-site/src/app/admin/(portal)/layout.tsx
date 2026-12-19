import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { company } from "@/config/company";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { getSession } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      <aside className="border-b border-white/8 bg-carbon-900 p-4 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0 lg:p-5">
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-8 lg:block">
          <div>
            <p className="font-display text-lg leading-tight font-black">{company.shortName}</p>
            <p className="text-xs font-bold tracking-[0.2em] text-safety uppercase">Ops Portal · {session.role.toLowerCase()}</p>
          </div>
          <div className="flex items-center gap-1 lg:mt-4">
            <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-carbon-300 hover:bg-white/5 hover:text-plaster" target="_blank">
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Site
            </Link>
            <LogoutButton />
          </div>
        </div>
        <AdminNav role={session.role} />
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-10">{children}</main>
    </div>
  );
}
