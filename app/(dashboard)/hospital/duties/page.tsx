import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { dutyRepository } from "@/repositories/duty.repository";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Clock } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function HospitalDutiesPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const duties = await dutyRepository.findAllGroupedByDepartment();

  const doctorDuties = duties.filter((d) => d.doctorId);
  const nurseDuties = duties.filter((d) => d.nurseId);

  const byDeptDoctor = doctorDuties.reduce<Record<string, typeof doctorDuties>>((acc, d) => {
    const dept = d.department ?? "Unassigned";
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(d);
    return acc;
  }, {});

  const byDeptNurse = nurseDuties.reduce<Record<string, typeof nurseDuties>>((acc, d) => {
    const dept = d.department ?? "Unassigned";
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(d);
    return acc;
  }, {});

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  function DutyList({
    byDept,
    type,
  }: {
    byDept: Record<string, typeof duties>;
    type: "doctor" | "nurse";
  }) {
    const avatarClass = type === "doctor" ? "bg-emerald-100 text-emerald-700" : "bg-pink-100 text-pink-700";
    if (Object.keys(byDept).length === 0) {
      return <p className="text-sm text-muted-foreground text-center py-8">No duties assigned</p>;
    }
    return (
      <div className="space-y-4">
        {Object.entries(byDept).map(([dept, depts]) => (
          <Card key={dept}>
            <CardContent className="pt-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                {dept} ({depts.length})
              </p>
              <div className="space-y-2">
                {depts.map((duty) => {
                  const person = type === "doctor" ? duty.doctor : duty.nurse;
                  return (
                    <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className={`text-xs ${avatarClass}`}>
                          {getInitials(person?.user.name ?? (type === "doctor" ? "D" : "N"))}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {type === "doctor" ? "Dr. " : ""}{person?.user.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatDate(duty.date)}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                        <Clock className="h-3 w-3" />{duty.shift}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Duties"
        description={`${doctorDuties.length} doctor duties · ${nurseDuties.length} nurse duties`}
      />

      <Tabs defaultValue="doctors">
        <TabsList>
          <TabsTrigger value="doctors">Doctors ({doctorDuties.length})</TabsTrigger>
          <TabsTrigger value="nurses">Nurses ({nurseDuties.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="doctors" className="mt-4">
          <DutyList byDept={byDeptDoctor} type="doctor" />
        </TabsContent>
        <TabsContent value="nurses" className="mt-4">
          <DutyList byDept={byDeptNurse} type="nurse" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
