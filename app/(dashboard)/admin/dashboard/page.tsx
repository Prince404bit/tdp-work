import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { analyticsService } from "@/services/analytics.service";
import { wardRepository } from "@/repositories/ward.repository";
import { nurseRepository } from "@/repositories/nurse.repository";
import { dutyRepository } from "@/repositories/duty.repository";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/shared/stat-card";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { AdminAppointmentChart } from "@/modules/analytics/admin-appointment-chart";
import { AppointmentStatusChart } from "@/modules/analytics/appointment-status-chart";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users, UserCheck, Calendar, Activity, FileText,
  AlertTriangle, ArrowRight, TrendingUp, Bed, Siren,
  Stethoscope, UserCog, Clock,
} from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function AdminDashboardPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/login");

  const [
    stats, trendData, statusGroups, pendingDoctors, recentUsers,
    recentAppointments, allWards, allNurses, todayDuties,
  ] = await Promise.all([
    analyticsService.getAdminStats(),
    analyticsService.getAdminAppointmentTrend(14),
    prisma.appointment.groupBy({ by: ["status"], _count: { status: true } }),
    prisma.doctor.findMany({ where: { isVerified: false }, include: { user: true }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.appointment.findMany({
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    wardRepository.findAllWithRooms(),
    nurseRepository.findAllGroupedByDepartment(),
    dutyRepository.findByDate(new Date()),
  ]);

  const statusData = statusGroups.map((g) => ({ status: g.status, count: g._count.status }));

  const icuWards = allWards.filter((w) => w.type === "ICU");
  const normalWards = allWards.filter((w) => w.type === "NORMAL");
  const emergencyWards = allWards.filter((w) => w.type === "EMERGENCY");

  // Group doctors by specialization (department proxy)
  const allDoctors = await prisma.doctor.findMany({ where: { isVerified: true }, include: { user: true } });
  const doctorsByDept = allDoctors.reduce<Record<string, typeof allDoctors>>((acc, d) => {
    const dept = d.specialization;
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(d);
    return acc;
  }, {});

  // Group nurses by department
  const nursesByDept = allNurses.reduce<Record<string, typeof allNurses>>((acc, n) => {
    const dept = n.department ?? "Unassigned";
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(n);
    return acc;
  }, {});

  // Group today's duties by department
  const doctorDuties = todayDuties.filter((d) => d.doctorId);
  const nurseDuties = todayDuties.filter((d) => d.nurseId);

  // Normal visiting patients (appointments today, not admitted)
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const todayVisits = await prisma.appointment.findMany({
    where: { scheduledAt: { gte: todayStart, lte: todayEnd }, status: { in: ["PENDING", "CONFIRMED"] } },
    include: { patient: { include: { user: true } }, doctor: { include: { user: true } } },
    orderBy: { scheduledAt: "asc" },
  });
  const visitsByDept = todayVisits.reduce<Record<string, typeof todayVisits>>((acc, a) => {
    const dept = a.doctor.specialization;
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(a);
    return acc;
  }, {});

  const SHIFT_COLOR: Record<string, string> = {
    MORNING: "bg-amber-100 text-amber-700",
    AFTERNOON: "bg-blue-100 text-blue-700",
    NIGHT: "bg-violet-100 text-violet-700",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">System overview · {formatDate(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/admin/doctors">Verify Doctors</Link></Button>
          <Button asChild size="sm"><Link href="/admin/users">Manage Users</Link></Button>
        </div>
      </div>

      {/* Pending doctors alert */}
      {stats.pendingDoctors > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-900/20">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <p className="text-sm text-amber-700 dark:text-amber-400">
            <strong>{stats.pendingDoctors}</strong> doctor{stats.pendingDoctors > 1 ? "s" : ""} pending verification.
          </p>
          <Button asChild variant="outline" size="sm" className="ml-auto border-amber-300 text-amber-700 hover:bg-amber-100">
            <Link href="/admin/doctors">Review</Link>
          </Button>
        </div>
      )}

      {/* Top stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Patients" value={stats.totalPatients} icon={Users} variant="blue" trend={{ value: 12, label: "this month" }} />
        <StatCard title="Total Doctors" value={stats.totalDoctors} icon={UserCheck} variant="green" />
        <StatCard title="Total Nurses" value={stats.totalNurses} icon={UserCog} variant="purple" />
        <StatCard title="Today's Appointments" value={stats.appointmentsToday} icon={Activity} variant="amber" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="This Month" value={stats.appointmentsThisMonth} icon={TrendingUp} variant="blue" description="Appointments" />
        <StatCard title="Medical Records" value={stats.totalRecords} icon={FileText} variant="purple" description="Total uploaded" />
        <StatCard title="Pending Verification" value={stats.pendingDoctors} icon={AlertTriangle} variant="amber" description="Doctors awaiting review" />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2"><AdminAppointmentChart data={trendData} /></div>
        <AppointmentStatusChart data={statusData} />
      </div>

      {/* ── WARD MANAGEMENT ─────────────────────────────────────────── */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Ward Management</h2>
        <div className="grid gap-6 lg:grid-cols-3">

          {/* ICU Ward */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader
                title={`ICU Ward (${icuWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0)} admitted)`}
                action={<Bed className="h-4 w-4 text-violet-500" />}
              />
            </CardHeader>
            <CardContent className="space-y-3">
              {icuWards.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No ICU wards configured</p>}
              {icuWards.map((ward) =>
                ward.rooms.map((room) => (
                  <div key={room.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">Room {room.roomNumber} · Floor {room.floor}</span>
                      <span className="text-xs text-muted-foreground">{room.admissions.length}/{room.capacity}</span>
                    </div>
                    {room.admissions.length === 0
                      ? <p className="text-xs text-muted-foreground">Vacant</p>
                      : room.admissions.map((adm) => (
                        <div key={adm.id} className="flex items-center gap-2 mt-1">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[10px] bg-violet-100 text-violet-700">{getInitials(adm.patient.user.name ?? "P")}</AvatarFallback>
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

          {/* Normal Ward */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader
                title={`Normal Ward (${normalWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0)} admitted)`}
                action={<Stethoscope className="h-4 w-4 text-blue-500" />}
              />
            </CardHeader>
            <CardContent className="space-y-3">
              {normalWards.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No normal wards configured</p>}
              {normalWards.map((ward) =>
                ward.rooms.map((room) => (
                  <div key={room.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">Room {room.roomNumber} · Floor {room.floor}</span>
                      <span className="text-xs text-muted-foreground">{room.admissions.length}/{room.capacity}</span>
                    </div>
                    {room.admissions.length === 0
                      ? <p className="text-xs text-muted-foreground">Vacant</p>
                      : room.admissions.map((adm) => (
                        <div key={adm.id} className="flex items-center gap-2 mt-1">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[10px] bg-blue-100 text-blue-700">{getInitials(adm.patient.user.name ?? "P")}</AvatarFallback>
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

          {/* Emergency Ward */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader
                title={`Emergency Ward (${emergencyWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0)} admitted)`}
                action={<Siren className="h-4 w-4 text-red-500" />}
              />
            </CardHeader>
            <CardContent className="space-y-3">
              {emergencyWards.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No emergency wards configured</p>}
              {emergencyWards.map((ward) =>
                ward.rooms.map((room) => (
                  <div key={room.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">Room {room.roomNumber} · Floor {room.floor}</span>
                      <span className="text-xs text-muted-foreground">{room.admissions.length}/{room.capacity}</span>
                    </div>
                    {room.admissions.length === 0
                      ? <p className="text-xs text-muted-foreground">Vacant</p>
                      : room.admissions.map((adm) => (
                        <div key={adm.id} className="flex items-center gap-2 mt-1">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[10px] bg-red-100 text-red-700">{getInitials(adm.patient.user.name ?? "P")}</AvatarFallback>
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
        </div>
      </div>

      {/* Normal Visiting Patients — dept-wise */}
      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            title={`Normal Visiting Patients Today (${todayVisits.length})`}
            action={
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/admin/appointments">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          {Object.keys(visitsByDept).length === 0
            ? <p className="text-sm text-muted-foreground text-center py-4">No visits scheduled today</p>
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

      {/* ── DOCTOR MANAGEMENT ───────────────────────────────────────── */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Doctor Management</h2>
        <div className="grid gap-6 lg:grid-cols-2">

          {/* Dept-wise doctors */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader
                title={`Doctors by Department (${allDoctors.length})`}
                action={
                  <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                    <Link href="/admin/doctors">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                }
              />
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(doctorsByDept).map(([dept, doctors]) => (
                <div key={dept}>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{dept} ({doctors.length})</p>
                  <div className="space-y-1.5">
                    {doctors.map((d) => (
                      <div key={d.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-[10px] bg-emerald-100 text-emerald-700">{getInitials(d.user.name ?? "D")}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">Dr. {d.user.name}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">#{d.licenseNumber}</p>
                        </div>
                        <StatusBadge status={d.isVerified ? "VERIFIED" : "UNVERIFIED"} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {allDoctors.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No verified doctors</p>}
            </CardContent>
          </Card>

          {/* Doctor daily duties today */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader title={`Doctor Duties Today (${doctorDuties.length})`} action={<Clock className="h-4 w-4 text-muted-foreground" />} />
            </CardHeader>
            <CardContent className="space-y-2">
              {doctorDuties.length === 0
                ? <p className="text-sm text-muted-foreground text-center py-4">No duties assigned today</p>
                : doctorDuties.map((duty) => (
                  <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] bg-emerald-100 text-emerald-700">
                        {getInitials(duty.doctor?.user.name ?? "D")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">Dr. {duty.doctor?.user.name}</p>
                      <p className="text-[10px] text-muted-foreground">{duty.department}</p>
                    </div>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                      {duty.shift}
                    </span>
                  </div>
                ))
              }
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── NURSE MANAGEMENT ────────────────────────────────────────── */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Nurse Management</h2>
        <div className="grid gap-6 lg:grid-cols-2">

          {/* Dept-wise nurses */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader
                title={`Nurses by Department (${allNurses.length})`}
                action={
                  <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                    <Link href="/admin/nurses">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                }
              />
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(nursesByDept).map(([dept, nurses]) => (
                <div key={dept}>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{dept} ({nurses.length})</p>
                  <div className="space-y-1.5">
                    {nurses.map((n) => (
                      <div key={n.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-[10px] bg-pink-100 text-pink-700">{getInitials(n.user.name ?? "N")}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{n.user.name}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">#{n.licenseNumber}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {allNurses.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No nurses registered</p>}
            </CardContent>
          </Card>

          {/* Nurse daily duties today */}
          <Card>
            <CardHeader className="pb-3">
              <SectionHeader title={`Nurse Duties Today (${nurseDuties.length})`} action={<Clock className="h-4 w-4 text-muted-foreground" />} />
            </CardHeader>
            <CardContent className="space-y-2">
              {nurseDuties.length === 0
                ? <p className="text-sm text-muted-foreground text-center py-4">No duties assigned today</p>
                : nurseDuties.map((duty) => (
                  <div key={duty.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="text-[10px] bg-pink-100 text-pink-700">
                        {getInitials(duty.nurse?.user.name ?? "N")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{duty.nurse?.user.name}</p>
                      <p className="text-[10px] text-muted-foreground">{duty.department}</p>
                    </div>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                      {duty.shift}
                    </span>
                  </div>
                ))
              }
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Existing tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <SectionHeader
              title="Pending Doctor Verifications"
              action={
                <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                  <Link href="/admin/doctors">All doctors <ArrowRight className="ml-1 h-3 w-3" /></Link>
                </Button>
              }
            />
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingDoctors.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-4">All doctors verified ✓</p>
              : pendingDoctors.map((d) => (
                <div key={d.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs font-semibold bg-amber-100 text-amber-700">{getInitials(d.user.name ?? "D")}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">Dr. {d.user.name}</p>
                    <p className="text-xs text-muted-foreground">{d.specialization} · {d.licenseNumber}</p>
                  </div>
                  <AdminVerifyButton doctorId={d.id} />
                </div>
              ))
            }
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <SectionHeader
              title="Recent Appointments"
              action={
                <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                  <Link href="/admin/appointments">All <ArrowRight className="ml-1 h-3 w-3" /></Link>
                </Button>
              }
            />
          </CardHeader>
          <CardContent className="space-y-2">
            {recentAppointments.map((apt) => (
              <div key={apt.id} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{apt.patient.user.name}</p>
                  <p className="text-xs text-muted-foreground">Dr. {apt.doctor.user.name} · {formatDate(apt.scheduledAt)}</p>
                </div>
                <StatusBadge status={apt.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <SectionHeader
            title="Recently Joined Users"
            action={
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/admin/users">All users <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {recentUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-3 rounded-lg border p-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                    {getInitials(u.name ?? u.email ?? "U")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{u.name ?? "—"}</p>
                  <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                </div>
                <StatusBadge status={u.role} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminVerifyButton({ doctorId }: { doctorId: string }) {
  return (
    <form action={async () => {
      "use server";
      await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/doctors/${doctorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify" }),
      });
    }}>
      <Button type="submit" size="sm" variant="outline" className="text-xs h-7 border-emerald-300 text-emerald-700 hover:bg-emerald-50">
        Verify
      </Button>
    </form>
  );
}
