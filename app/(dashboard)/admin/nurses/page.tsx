import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { nurseRepository } from "@/repositories/nurse.repository";
import { dutyRepository } from "@/repositories/duty.repository";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Phone, Award } from "lucide-react";
import { getInitials } from "@/utils/helpers";

export default async function AdminNursesPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/login");

  const [allNurses] = await nurseRepository.findAll(1, 200);
  const todayDuties = await dutyRepository.findByDate(new Date());
  const nurseDuties = todayDuties.filter((d) => d.nurseId);

  const nursesByDept = allNurses.reduce<Record<string, typeof allNurses>>((acc, n) => {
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
      <PageHeader title="Nurse Management" description={`${allNurses.length} registered nurses`} />

      {/* Dept-wise nurses */}
      <div className="space-y-6">
        {Object.entries(nursesByDept).map(([dept, nurses]) => (
          <Card key={dept}>
            <CardContent className="pt-4">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                {dept} — {nurses.length} nurse{nurses.length !== 1 ? "s" : ""}
              </p>
              <div className="space-y-2">
                {nurses.map((n) => (
                  <div key={n.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="font-bold bg-pink-100 text-pink-700">
                        {getInitials(n.user.name ?? "N")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{n.user.name}</p>
                      <p className="text-xs text-muted-foreground">{n.user.email}</p>
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-muted-foreground">
                        {n.qualification && <span className="flex items-center gap-1"><Award className="h-3 w-3" />{n.qualification}</span>}
                        {n.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{n.phone}</span>}
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded">#{n.licenseNumber}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
        {allNurses.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-sm text-muted-foreground">No nurses registered yet</p>
          </div>
        )}
      </div>

      {/* Today's nurse duties */}
      {nurseDuties.length > 0 && (
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Today&apos;s Duties ({nurseDuties.length})
            </p>
            <div className="space-y-2">
              {nurseDuties.map((duty) => (
                <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-pink-100 text-pink-700">
                      {getInitials(duty.nurse?.user.name ?? "N")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{duty.nurse?.user.name}</p>
                    <p className="text-xs text-muted-foreground">{duty.department}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                    {duty.shift}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
