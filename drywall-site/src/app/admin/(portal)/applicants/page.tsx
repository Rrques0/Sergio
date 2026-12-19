import type { Metadata } from "next";
import { ApplicantStatusSelect } from "@/components/admin/ApplicantStatus";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { dateTime, formatPhone } from "@/lib/format";
import { applicantRoleLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Applicants" };

export default async function ApplicantsPage() {
  await requirePage("viewApplicants");
  const applicants = await prisma.applicant.findMany({ orderBy: { createdAt: "desc" }, take: 300 });

  return (
    <>
      <PageTitle title="Applicants" subtitle="From the Careers page. Call good ones the same day." />
      {applicants.length === 0 ? (
        <p className="card-dark p-8 text-center text-carbon-300">No applications yet.</p>
      ) : (
        <ul className="grid gap-3">
          {applicants.map((a) => (
            <li key={a.id} className="card-dark grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr_10rem] sm:items-center sm:p-5">
              <div className="min-w-0">
                <p className="font-semibold">
                  {a.name} <span className="font-normal text-carbon-400">· {applicantRoleLabel[a.role]}</span>
                </p>
                <p className="text-sm text-carbon-300">
                  <a href={`tel:${a.phone}`} className="hover:text-safety">
                    {formatPhone(a.phone)}
                  </a>{" "}
                  · {a.yearsExperience} yrs · {a.ownTools ? "Has tools" : "No tools"} · {dateTime(a.createdAt)}
                </p>
              </div>
              <p className="text-sm text-carbon-300">{a.notes}</p>
              <ApplicantStatusSelect id={a.id} status={a.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
