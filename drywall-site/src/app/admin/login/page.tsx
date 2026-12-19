import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { company } from "@/config/company";
import { LoginForm } from "@/components/admin/LoginForm";
import { homeFor } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  return (
    <div className="blueprint-grid flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-carbon-800 p-8 shadow-2xl">
        <p className="eyebrow">Operations portal</p>
        <h1 className="mt-2 text-3xl font-black">{company.name}</h1>
        <p className="mt-2 mb-6 text-carbon-300">Leads, quotes, job costing, and KPIs.</p>
        <LoginForm />
      </div>
    </div>
  );
}
