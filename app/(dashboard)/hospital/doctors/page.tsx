import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dutyRepository } from "@/repositories/duty.repository";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Award, Phone, Clock } from "lucide-react";
import { getInitials } from "@/utils/helpers";

export default async function HospitalDoctorsPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const [allDoctors, todayDuties] = await Promise.all([
    prisma.doctor.findMany({ include: { user: true }, orderBy: { specialization: "asc" } }),
    dutyRepository.findByDate(new Date()),
  ]);

  const doctorDuties = todayDuties.filter((d) => d.doctorId);
  const dutyMap = Object.fromEntries(doctorDuties.map((d) => [d.doctorId!, d]));

  const byDept = allDoctors.reduce<Record<string, typeof allDoctors>>((acc, d) => {
    if (!acc[d.specialization]) acc[d.specialization] = [];
    acc[d.specialization].push(d);
    return acc;
  }, {});

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Doctors" description={`${allDoctors.length} registered · ${doctorDuties.length} on duty today`} />

      {Object.entries(byDept).map(([dept, doctors]) => (
        <Card key={dept}>
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              {dept} ({doctors.length})
            </p>
            <div className="space-y-2">
              {doctors.map((d) => {
                const duty = dutyMap[d.id];
                return (
                  <div key={d.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold text-xs">
                        {getInitials(d.user.name ?? "D")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">Dr. {d.user.name}</p>
                        <StatusBadge status={d.isVerified ? "VERIFIED" : "UNVERIFIED"} />
                      </div>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted-foreground">
                        {d.qualification && <span className="flex items-center gap-1"><Award className="h-3 w-3" />{d.qualification}</span>}
                        {d.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{d.phone}</span>}
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded">#{d.licenseNumber}</span>
                      </div>
                    </div>
                    {duty
                      ? <span className={`text-xs font-semibold px-2 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                          <Clock className="h-3 w-3 inline mr-1" />{duty.shift}
                        </span>
                      : <span className="text-xs text-muted-foreground">No duty today</span>
                    }
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}

      {allDoctors.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <p className="text-sm text-muted-foreground">No doctors registered</p>
        </div>
      )}
    </div>
  );
}
