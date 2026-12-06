import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { OperationForm } from "@/modules/hospital/operation-form";

export default async function NewOperationPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const [patients, doctors] = await Promise.all([
    prisma.patient.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.doctor.findMany({
      where: { isVerified: true },
      include: { user: true },
      orderBy: { specialization: "asc" },
    }),
  ]);

  const patientList = patients.map((p) => ({ id: p.id, user: { name: p.user.name } }));
  const doctorList = doctors.map((d) => ({ id: d.id, user: { name: d.user.name }, specialization: d.specialization }));

  return (
    <div className="space-y-6">
      <PageHeader title="Schedule Operation" description="Create a new surgical operation record" />
      <OperationForm patients={patientList} doctors={doctorList} />
    </div>
  );
}
