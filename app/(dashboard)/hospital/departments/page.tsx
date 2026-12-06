import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stethoscope, Users, ArrowRight } from "lucide-react";

export default async function HospitalDepartmentsPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const [doctors, todayAppointments] = await Promise.all([
    prisma.doctor.findMany({
      where: { isVerified: true },
      select: { id: true, specialization: true },
    }),
    prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: todayStart, lte: todayEnd },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      include: { doctor: { select: { specialization: true } } },
    }),
  ]);

  const deptMap: Record<string, { doctorCount: number; patientCount: number }> = {};

  for (const doc of doctors) {
    if (!deptMap[doc.specialization]) deptMap[doc.specialization] = { doctorCount: 0, patientCount: 0 };
    deptMap[doc.specialization].doctorCount++;
  }

  for (const appt of todayAppointments) {
    const dept = appt.doctor.specialization;
    if (!deptMap[dept]) deptMap[dept] = { doctorCount: 0, patientCount: 0 };
    deptMap[dept].patientCount++;
  }

  const departments = Object.entries(deptMap).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description={`${departments.length} departments · ${doctors.length} verified doctors`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map(([dept, stats]) => (
          <Card key={dept} className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100">
                  <Stethoscope className="h-5 w-5 text-cyan-700" />
                </div>
                <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                  <Link href={`/hospital/departments/${encodeURIComponent(dept)}`}>
                    View <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </Button>
              </div>
              <h3 className="font-semibold text-sm mb-3">{dept}</h3>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {stats.doctorCount} doctor{stats.doctorCount !== 1 ? "s" : ""}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3 text-blue-500" />
                  {stats.patientCount} patient{stats.patientCount !== 1 ? "s" : ""} today
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {departments.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Stethoscope className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No departments found. Add verified doctors to see departments.</p>
        </div>
      )}
    </div>
  );
}
