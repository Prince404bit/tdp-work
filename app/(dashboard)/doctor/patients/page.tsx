import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { doctorRepository } from "@/repositories/doctor.repository";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users } from "lucide-react";
import { getInitials, formatDate } from "@/utils/helpers";
import type { Metadata } from "next";
import type { PatientCategory } from "@prisma/client";

export const metadata: Metadata = { title: "My Patients" };

export default async function DoctorPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "DOCTOR") redirect("/login");

  const doctor = await doctorRepository.findByUserId(session.user.id);
  if (!doctor) redirect("/doctor/profile");

  const { category } = await searchParams;
  const validCategories: PatientCategory[] = ["ICU", "EMERGENCY", "NORMAL_VISIT", "NORMAL_WARD"];
  const categoryFilter = validCategories.includes(category as PatientCategory)
    ? (category as PatientCategory)
    : null;

  let patients;
  let pageTitle = "My Patients";

  if (categoryFilter === "ICU" || categoryFilter === "EMERGENCY") {
    // Show ward-admitted patients linked to this doctor via appointments
    const patientIds = await prisma.appointment.findMany({
      where: { doctorId: doctor.id },
      select: { patientId: true },
      distinct: ["patientId"],
    });
    const admissions = await prisma.wardAdmission.findMany({
      where: {
        status: "ADMITTED",
        category: categoryFilter,
        patientId: { in: patientIds.map((p) => p.patientId) },
      },
      include: {
        patient: { include: { user: true } },
        room: { include: { ward: true } },
      },
      orderBy: { admittedAt: "desc" },
    });
    pageTitle = categoryFilter === "ICU" ? "ICU Patients" : "Emergency Patients";

    return (
      <div className="space-y-6">
        <PageHeader title={pageTitle} description={`${admissions.length} currently admitted`} />
        {admissions.length === 0 ? (
          <EmptyState icon={Users} title={`No ${pageTitle.toLowerCase()}`} description="No patients currently admitted in this category." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {admissions.map((adm) => (
              <Card key={adm.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback className="bg-violet-100 text-violet-700 font-semibold">
                        {getInitials(adm.patient.user.name ?? "P")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{adm.patient.user.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">{adm.patient.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <StatusBadge status={adm.status} />
                  </div>
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Ward: {adm.room.ward.name} · Room {adm.room.roomNumber}</p>
                    <p>Admitted: {formatDate(adm.admittedAt)}</p>
                    {adm.patient.bloodGroup && <p>Blood: {adm.patient.bloodGroup}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Default: all patients via appointments
  const patientIds = await prisma.appointment.findMany({
    where: { doctorId: doctor.id },
    select: { patientId: true },
    distinct: ["patientId"],
  });

  patients = await prisma.patient.findMany({
    where: { id: { in: patientIds.map((p) => p.patientId) } },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="My Patients" description={`${patients.length} patient${patients.length !== 1 ? "s" : ""}`} />
      {patients.length === 0 ? (
        <EmptyState icon={Users} title="No patients yet" description="Patients who book appointments with you will appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((p) => (
            <Card key={p.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="flex items-center gap-4 p-4">
                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                    {getInitials(p.user.name ?? p.user.email ?? "P")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{p.user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{p.user.email}</p>
                  <p className="text-xs font-mono text-muted-foreground">{p.id.slice(0, 8).toUpperCase()}</p>
                  <div className="flex gap-2 mt-1">
                    {p.bloodGroup && <span className="text-xs font-semibold bg-muted rounded px-1.5 py-0.5">{p.bloodGroup}</span>}
                    {p.gender && <span className="text-xs text-muted-foreground capitalize">{p.gender.toLowerCase()}</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
