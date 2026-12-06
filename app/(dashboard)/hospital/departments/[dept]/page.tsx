import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Award, Phone, Bed, Scissors, Clock } from "lucide-react";
import { getInitials } from "@/utils/helpers";

const SHIFT_COLOR: Record<string, string> = {
  MORNING: "bg-amber-100 text-amber-700",
  AFTERNOON: "bg-blue-100 text-blue-700",
  NIGHT: "bg-violet-100 text-violet-700",
};

const AVAIL_STATUS_MAP: Record<string, { label: string; className: string }> = {
  AVAILABLE:   { label: "Available",   className: "bg-emerald-100 text-emerald-700" },
  ON_DUTY:     { label: "On Duty",     className: "bg-blue-100 text-blue-700" },
  OFF_DUTY:    { label: "Off Duty",    className: "bg-slate-100 text-slate-600" },
  UNAVAILABLE: { label: "Unavailable", className: "bg-red-100 text-red-700" },
};

export default async function DepartmentDetailPage({
  params,
}: {
  params: Promise<{ dept: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const { dept } = await params;
  const deptName = decodeURIComponent(dept);

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const [doctors, todayDuties, todayOps, wardAdmissions, todayAppointments] = await Promise.all([
    prisma.doctor.findMany({
      where: { specialization: deptName, isVerified: true },
      include: { user: true },
    }),
    prisma.dailyDuty.findMany({
      where: { date: { gte: todayStart, lte: todayEnd }, doctorId: { not: null } },
      select: { doctorId: true, shift: true },
    }),
    prisma.operation.findMany({
      where: {
        scheduledAt: { gte: todayStart, lte: todayEnd },
        status: { in: ["SCHEDULED", "IN_PROGRESS"] },
      },
      include: { patient: { include: { user: true } } },
    }),
    prisma.wardAdmission.findMany({
      where: { status: "ADMITTED" },
      include: { room: true },
    }),
    prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: todayStart, lte: todayEnd },
        status: { in: ["PENDING", "CONFIRMED"] },
        doctor: { specialization: deptName },
      },
      include: { patient: { include: { user: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
  ]);

  if (doctors.length === 0 && todayAppointments.length === 0) notFound();

  const dutyMap = Object.fromEntries(todayDuties.map((d) => [d.doctorId!, d]));
  const opMap = Object.fromEntries(todayOps.map((o) => [o.doctorId, o]));
  const admissionRoomMap = Object.fromEntries(wardAdmissions.map((a) => [a.patientId, a.room]));

  const enrichedDoctors = doctors.map((doc) => {
    const duty = dutyMap[doc.id];
    const op = opMap[doc.id];
    const docPatientIds = todayAppointments.filter((a) => a.doctorId === doc.id).map((a) => a.patientId);
    const room = docPatientIds.map((pid) => admissionRoomMap[pid]).find(Boolean);

    let availabilityStatus = "OFF_DUTY";
    if (op?.status === "IN_PROGRESS") availabilityStatus = "UNAVAILABLE";
    else if (duty) availabilityStatus = "ON_DUTY";
    else if (docPatientIds.length > 0) availabilityStatus = "AVAILABLE";

    return { doc, duty, op, room, availabilityStatus, patientCount: docPatientIds.length };
  });

  const uniquePatients = [...new Map(todayAppointments.map((a) => [a.patientId, a])).values()];

  return (
    <div className="space-y-6">
      <PageHeader
        title={deptName}
        description={`${doctors.length} doctor${doctors.length !== 1 ? "s" : ""} · ${uniquePatients.length} patient${uniquePatients.length !== 1 ? "s" : ""} today`}
      />

      {/* Doctors */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
          Doctors ({doctors.length})
        </p>
        <div className="space-y-3">
          {enrichedDoctors.map(({ doc, duty, op, room, availabilityStatus, patientCount }) => {
            const avail = AVAIL_STATUS_MAP[availabilityStatus] ?? AVAIL_STATUS_MAP.OFF_DUTY;
            return (
              <Card key={doc.id}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold text-xs">
                        {getInitials(doc.user.name ?? "D")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">Dr. {doc.user.name}</p>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${avail.className}`}>
                          {avail.label}
                        </span>
                        {duty && (
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${SHIFT_COLOR[duty.shift] ?? "bg-muted text-muted-foreground"}`}>
                            <Clock className="h-3 w-3" />{duty.shift}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-muted-foreground">
                        {doc.qualification && (
                          <span className="flex items-center gap-1"><Award className="h-3 w-3" />{doc.qualification}</span>
                        )}
                        {doc.phone && (
                          <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{doc.phone}</span>
                        )}
                        {doc.yearsExperience != null && (
                          <span>{doc.yearsExperience}y exp</span>
                        )}
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded">#{doc.licenseNumber}</span>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs">
                        {room && (
                          <span className="flex items-center gap-1 text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
                            <Bed className="h-3 w-3" />Room {room.roomNumber}
                          </span>
                        )}
                        {op && (
                          <span className="flex items-center gap-1 text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full">
                            <Scissors className="h-3 w-3" />
                            {op.status === "IN_PROGRESS" ? "Operating: " : "Scheduled: "}
                            {op.patient.user.name}
                          </span>
                        )}
                        {patientCount > 0 && (
                          <span className="text-muted-foreground">{patientCount} patient{patientCount !== 1 ? "s" : ""} today</span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Today's Patients */}
      {uniquePatients.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Patients Today ({uniquePatients.length})
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {uniquePatients.map((appt) => (
              <Card key={appt.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold text-xs">
                      {getInitials(appt.patient.user.name ?? "P")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{appt.patient.user.name}</p>
                    <p className="text-xs font-mono text-muted-foreground">{appt.patient.id.slice(0, 8).toUpperCase()}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={appt.status} />
                      {admissionRoomMap[appt.patientId] && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Bed className="h-3 w-3" />Room {admissionRoomMap[appt.patientId].roomNumber}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
