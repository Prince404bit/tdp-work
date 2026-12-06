import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { wardRepository } from "@/repositories/ward.repository";
import { nurseRepository } from "@/repositories/nurse.repository";
import { dutyRepository } from "@/repositories/duty.repository";
import { StatCard } from "@/components/shared/stat-card";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users, UserCheck, UserCog, Bed, Siren, Stethoscope,
  ArrowRight, Clock, Building2, Scissors,
} from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function HospitalDashboardPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const [
    totalPatients, totalDoctors, allNurses, allWards, todayDuties, todayVisits, todayOps,
  ] = await Promise.all([
    prisma.patient.count(),
    prisma.doctor.count({ where: { isVerified: true } }),
    nurseRepository.findAllGroupedByDepartment(),
    wardRepository.findAllWithRooms(),
    dutyRepository.findByDate(new Date()),
    prisma.appointment.findMany({
      where: { scheduledAt: { gte: todayStart, lte: todayEnd }, status: { in: ["PENDING", "CONFIRMED"] } },
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.operation.findMany({
      where: { scheduledAt: { gte: todayStart, lte: todayEnd }, status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
    }),
  ]);

  const icuWards = allWards.filter((w) => w.type === "ICU");
  const normalWards = allWards.filter((w) => w.type === "NORMAL");
  const emergencyWards = allWards.filter((w) => w.type === "EMERGENCY");

  const icuAdmitted = icuWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
  const normalAdmitted = normalWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
  const emergencyAdmitted = emergencyWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);

  const allDoctors = await prisma.doctor.findMany({ where: { isVerified: true }, include: { user: true } });
  const doctorsByDept = allDoctors.reduce<Record<string, typeof allDoctors>>((acc, d) => {
    if (!acc[d.specialization]) acc[d.specialization] = [];
    acc[d.specialization].push(d);
    return acc;
  }, {});

  const doctorDuties = todayDuties.filter((d) => d.doctorId);
  const nurseDuties = todayDuties.filter((d) => d.nurseId);

  const opMap = Object.fromEntries(todayOps.map((o) => [o.doctorId, o]));
  const doctorDutyMap = Object.fromEntries(doctorDuties.map((d) => [d.doctorId!, d]));

  const visitsByDeptCount = todayVisits.reduce<Record<string, number>>((acc, a) => {
    const dept = a.doctor.specialization;
    acc[dept] = (acc[dept] ?? 0) + 1;
    return acc;
  }, {});

  const visitsByDept = todayVisits.reduce<Record<string, typeof todayVisits>>((acc, a) => {
    const dept = a.doctor.specialization;
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(a);
    return acc;
  }, {});

  const nursesByDept = allNurses.reduce<Record<string, typeof allNurses>>((acc, n) => {
    const dept = n.department ?? "Unassigned";
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(n);
    return acc;
  }, {});

  function getDoctorAvailability(doctorId: string): { label: string; className: string } {
    const op = opMap[doctorId];
    const duty = doctorDutyMap[doctorId];
    if (op?.status === "IN_PROGRESS") return { label: "Unavailable", className: "bg-red-100 text-red-700" };
    if (duty) return { label: "On Duty", className: "bg-blue-100 text-blue-700" };
    const hasAppts = todayVisits.some((a) => a.doctorId === doctorId);
    if (hasAppts) return { label: "Available", className: "bg-emerald-100 text-emerald-700" };
    return { label: "Off Duty", className: "bg-slate-100 text-slate-600" };
  }

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  const WARD_COLOR = {
    ICU: { avatar: "bg-violet-100 text-violet-700", border: "border-l-4 border-l-violet-500" },
    NORMAL: { avatar: "bg-blue-100 text-blue-700", border: "border-l-4 border-l-blue-500" },
    EMERGENCY: { avatar: "bg-red-100 text-red-700", border: "border-l-4 border-l-red-500" },
  } as const;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Building2 className="h-6 w-6 text-cyan-600" /> Hospital Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{formatDate(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/hospital/wards">Ward Details</Link></Button>
          <Button asChild size="sm"><Link href="/hospital/duties">Today&apos;s Duties</Link></Button>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/hospital/patients">
          <StatCard title="Total Patients" value={totalPatients} icon={Users} variant="blue" description="Registered" />
        </Link>
        <Link href="/hospital/doctors">
          <StatCard title="Total Doctors" value={totalDoctors} icon={UserCheck} variant="green" description="Verified" />
        </Link>
        <Link href="/hospital/nurses">
          <StatCard title="Total Nurses" value={allNurses.length} icon={UserCog} variant="purple" description="Active" />
        </Link>
        <StatCard title="Visiting Today" value={todayVisits.length} icon={Stethoscope} variant="amber" description="Appointments" />
      </div>

      {/* Ward admission stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/hospital/wards?type=ICU">
          <StatCard title="ICU Admitted" value={icuAdmitted} icon={Bed} variant="purple" description="Currently in ICU" />
        </Link>
        <Link href="/hospital/wards?type=NORMAL">
          <StatCard title="Normal Ward" value={normalAdmitted} icon={Bed} variant="blue" description="Currently admitted" />
        </Link>
        <Link href="/hospital/wards?type=EMERGENCY">
          <StatCard title="Emergency" value={emergencyAdmitted} icon={Siren} variant="amber" description="Currently admitted" />
        </Link>
      </div>

      {/* ── WARD SECTIONS ─────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Ward Overview</h2>
          <Button asChild variant="ghost" size="sm" className="text-xs">
            <Link href="/hospital/wards">Full details <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {(["ICU", "NORMAL", "EMERGENCY"] as const).map((wardType) => {
            const wards = allWards.filter((w) => w.type === wardType);
            const colors = WARD_COLOR[wardType];
            const Icon = wardType === "EMERGENCY" ? Siren : Bed;
            const admitted = wards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
            return (
              <Card key={wardType} className={colors.border}>
                <CardHeader className="pb-3">
                  <SectionHeader
                    title={`${wardType === "NORMAL" ? "Normal" : wardType === "ICU" ? "ICU" : "Emergency"} Ward (${admitted})`}
                    action={<Icon className="h-4 w-4 text-muted-foreground" />}
                  />
                </CardHeader>
                <CardContent className="space-y-3 max-h-72 overflow-y-auto">
                  {wards.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No wards configured</p>}
                  {wards.map((ward) =>
                    ward.rooms.map((room) => (
                      <div key={room.id} className="rounded-lg border p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold">Room {room.roomNumber} · Floor {room.floor}</span>
                          <span className="text-xs text-muted-foreground">{room.admissions.length}/{room.capacity}</span>
                        </div>
                        {room.admissions.length === 0
                          ? <p className="text-xs text-muted-foreground italic">Vacant</p>
                          : room.admissions.map((adm) => (
                            <div key={adm.id} className="flex items-center gap-2 mt-1.5">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className={`text-[10px] ${colors.avatar}`}>
                                  {getInitials(adm.patient.user.name ?? "P")}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">{adm.patient.user.name}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{adm.patient.id.slice(0, 8).toUpperCase()}</p>
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Normal Visiting — dept-wise */}
      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            title={`Normal Visiting Today (${todayVisits.length})`}
            action={
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/hospital/patients">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          {Object.keys(visitsByDept).length === 0
            ? <p className="text-sm text-muted-foreground text-center py-4">No visits today</p>
            : Object.entries(visitsByDept).map(([dept, visits]) => (
              <div key={dept} className="mb-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{dept} ({visits.length})</p>
                <div className="space-y-1.5">
                  {visits.map((v) => (
                    <div key={v.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{getInitials(v.patient.user.name ?? "P")}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{v.patient.user.name}</p>
                        <p className="text-[10px] text-muted-foreground">Dr. {v.doctor.user.name} · {formatDate(v.scheduledAt, "h:mm a")}</p>
                      </div>
                      <StatusBadge status={v.status} />
                    </div>
                  ))}
                </div>
              </div>
            ))
          }
        </CardContent>
      </Card>

      {/* Doctors & Nurses duties */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Doctor duties */}
        <Card>
          <CardHeader className="pb-3">
            <SectionHeader
              title={`Doctor Duties Today (${doctorDuties.length})`}
              action={
                <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                  <Link href="/hospital/duties">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
                </Button>
              }
            />
          </CardHeader>
          <CardContent className="space-y-2">
            {doctorDuties.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-4">No duties today</p>
              : doctorDuties.map((duty) => (
                <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-[10px] bg-emerald-100 text-emerald-700">{getInitials(duty.doctor?.user.name ?? "D")}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">Dr. {duty.doctor?.user.name}</p>
                    <p className="text-[10px] text-muted-foreground">{duty.department}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>{duty.shift}</span>
                </div>
              ))
            }
          </CardContent>
        </Card>

        {/* Nurse duties */}
        <Card>
          <CardHeader className="pb-3">
            <SectionHeader
              title={`Nurse Duties Today (${nurseDuties.length})`}
              action={
                <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                  <Link href="/hospital/duties">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
                </Button>
              }
            />
          </CardHeader>
          <CardContent className="space-y-2">
            {nurseDuties.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-4">No duties today</p>
              : nurseDuties.map((duty) => (
                <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-[10px] bg-pink-100 text-pink-700">{getInitials(duty.nurse?.user.name ?? "N")}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{duty.nurse?.user.name}</p>
                    <p className="text-[10px] text-muted-foreground">{duty.department}</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>{duty.shift}</span>
                </div>
              ))
            }
          </CardContent>
        </Card>
      </div>

      {/* Dept-wise doctors with availability */}
      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            title={`Departments & Doctors (${allDoctors.length})`}
            action={
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/hospital/departments">All Depts <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          {Object.entries(doctorsByDept).map(([dept, doctors]) => (
            <div key={dept} className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {dept} · {doctors.length} doctor{doctors.length !== 1 ? "s" : ""}
                  {visitsByDeptCount[dept] ? ` · ${visitsByDeptCount[dept]} patient${visitsByDeptCount[dept] !== 1 ? "s" : ""} today` : ""}
                </p>
                <Button asChild variant="ghost" size="sm" className="text-xs h-6 px-2">
                  <Link href={`/hospital/departments/${encodeURIComponent(dept)}`}>Details</Link>
                </Button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {doctors.map((d) => {
                  const avail = getDoctorAvailability(d.id);
                  const op = opMap[d.id];
                  const duty = doctorDutyMap[d.id];
                  return (
                    <div key={d.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px] bg-emerald-100 text-emerald-700">{getInitials(d.user.name ?? "D")}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">Dr. {d.user.name}</p>
                        {op && (
                          <p className="text-[10px] text-orange-600 flex items-center gap-0.5 truncate">
                            <Scissors className="h-2.5 w-2.5" />{op.patient.user.name}
                          </p>
                        )}
                        {!op && duty && (
                          <p className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />{duty.shift}
                          </p>
                        )}
                      </div>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${avail.className}`}>{avail.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {allDoctors.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No verified doctors</p>}
        </CardContent>
      </Card>

      {/* Dept-wise nurses */}
      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            title={`Nurses by Department (${allNurses.length})`}
            action={
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/hospital/nurses">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          {Object.entries(nursesByDept).map(([dept, nurses]) => (
            <div key={dept} className="mb-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{dept} ({nurses.length})</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {nurses.map((n) => (
                  <div key={n.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] bg-pink-100 text-pink-700">{getInitials(n.user.name ?? "N")}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{n.user.name}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">#{n.licenseNumber}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {allNurses.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No nurses registered</p>}
        </CardContent>
      </Card>
    </div>
  );
}
