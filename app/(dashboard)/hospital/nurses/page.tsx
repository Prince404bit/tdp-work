import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { nurseRepository } from "@/repositories/nurse.repository";
import { dutyRepository } from "@/repositories/duty.repository";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Award, Phone, Clock } from "lucide-react";
import { getInitials } from "@/utils/helpers";

export default async function HospitalNursesPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const [allNurses, todayDuties] = await Promise.all([
    nurseRepository.findAllGroupedByDepartment(),
    dutyRepository.findByDate(new Date()),
  ]);

  const nurseDuties = todayDuties.filter((d) => d.nurseId);
  const dutyMap = Object.fromEntries(nurseDuties.map((d) => [d.nurseId!, d]));

  const byDept = allNurses.reduce<Record<string, typeof allNurses>>((acc, n) => {
    const dept = n.department ?? "Unassigned";
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(n);
    return acc;
  }, {});

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Nurses" description={`${allNurses.length} registered · ${nurseDuties.length} on duty today`} />

      {Object.entries(byDept).map(([dept, nurses]) => (
        <Card key={dept}>
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              {dept} ({nurses.length})
            </p>
            <div className="space-y-2">
              {nurses.map((n) => {
                const duty = dutyMap[n.id];
                return (
                  <div key={n.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-pink-100 text-pink-700 font-bold text-xs">
                        {getInitials(n.user.name ?? "N")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{n.user.name}</p>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted-foreground">
                        {n.qualification && <span className="flex items-center gap-1"><Award className="h-3 w-3" />{n.qualification}</span>}
                        {n.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{n.phone}</span>}
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded">#{n.licenseNumber}</span>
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

      {allNurses.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <p className="text-sm text-muted-foreground">No nurses registered</p>
        </div>
      )}
    </div>
  );
}
