import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { nurseRepository } from "@/repositories/nurse.repository";
import { wardRepository } from "@/repositories/ward.repository";
import { dutyRepository } from "@/repositories/duty.repository";
import { StatCard } from "@/components/shared/stat-card";
import { SectionHeader } from "@/components/shared/section-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bed, Users, Clock, Siren } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function NurseDashboardPage() {
  const session = await auth();
  if (!session || session.user.role !== "NURSE") redirect("/login");

  const nurse = await nurseRepository.findByUserId(session.user.id);
  if (!nurse) redirect("/login");

  const [allWards, todayDuties] = await Promise.all([
    wardRepository.findAllWithRooms(),
    dutyRepository.findByDate(new Date()),
  ]);

  const myDuties = todayDuties.filter((d) => d.nurseId === nurse.id);
  const icuAdmitted = allWards
    .filter((w) => w.type === "ICU")
    .reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
  const emergencyAdmitted = allWards
    .filter((w) => w.type === "EMERGENCY")
    .reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
  const normalAdmitted = allWards
    .filter((w) => w.type === "NORMAL")
    .reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome, {session.user.name} 🏥</h1>
        <p className="text-sm text-muted-foreground mt-1">{nurse.department} · {formatDate(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="ICU Patients" value={icuAdmitted} icon={Bed} variant="purple" description="Currently admitted" />
        <StatCard title="Emergency Patients" value={emergencyAdmitted} icon={Siren} variant="amber" description="Currently admitted" />
        <StatCard title="Normal Ward" value={normalAdmitted} icon={Users} variant="blue" description="Currently admitted" />
        <StatCard title="My Duties Today" value={myDuties.length} icon={Clock} variant="green" description="Assigned shifts" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* My duties today */}
        <Card>
          <CardHeader className="pb-3">
            <SectionHeader title={`My Duties Today (${myDuties.length})`} />
          </CardHeader>
          <CardContent className="space-y-2">
            {myDuties.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-4">No duties assigned today</p>
              : myDuties.map((duty) => (
                <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{duty.department}</p>
                    {duty.notes && <p className="text-xs text-muted-foreground">{duty.notes}</p>}
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                    {duty.shift}
                  </span>
                </div>
              ))
            }
          </CardContent>
        </Card>

        {/* Ward overview */}
        <Card>
          <CardHeader className="pb-3">
            <SectionHeader title="Ward Overview" />
          </CardHeader>
          <CardContent className="space-y-3">
            {allWards.map((ward) => {
              const admitted = ward.rooms.reduce((s, r) => s + r.admissions.length, 0);
              const capacity = ward.rooms.reduce((s, r) => s + r.capacity, 0);
              return (
                <div key={ward.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">{ward.name}</span>
                    <span className="text-xs text-muted-foreground">{admitted}/{capacity} beds</span>
                  </div>
                  <div className="space-y-1">
                    {ward.rooms.map((room) => (
                      <div key={room.id} className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Room {room.roomNumber}</span>
                        <span>{room.admissions.length}/{room.capacity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {allWards.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No wards configured</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
