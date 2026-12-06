import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bed, Calendar, FileText, Scissors, Hash } from "lucide-react";
import { formatDate, formatDateTime, getInitials } from "@/utils/helpers";

export default async function HospitalPatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const { id } = await params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      user: true,
      hospitalRecords: { orderBy: { createdAt: "asc" } },
      appointments: {
        include: { doctor: { include: { user: true } } },
        orderBy: { scheduledAt: "desc" },
      },
      records: {
        include: { doctor: { include: { user: true } } },
        orderBy: { recordedAt: "desc" },
      },
      operations: {
        include: { doctor: { include: { user: true } } },
        orderBy: { scheduledAt: "desc" },
      },
      wardAdmissions: {
        include: { room: { include: { ward: true } } },
        orderBy: { admittedAt: "desc" },
      },
    },
  });

  if (!patient) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={patient.user.name ?? "Patient"}
        description={`Global ID: ${patient.globalPatientId ?? patient.id.slice(0, 8).toUpperCase()}`}
      />

      {/* Identity Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Global Patient ID</p>
            <p className="text-sm font-mono font-bold text-blue-700 break-all">{patient.globalPatientId ?? patient.id}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Unique across all hospitals</p>
          </CardContent>
        </Card>
        {patient.hospitalRecords.map((hr) => (
          <Card key={hr.id} className="border-l-4 border-l-cyan-500">
            <CardContent className="p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{hr.hospitalName}</p>
              <p className="text-sm font-mono font-bold text-cyan-700">{hr.hospitalPatientId}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Hospital-specific ID</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Patient Info */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4 mb-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-blue-100 text-blue-700 font-bold text-lg">
                {getInitials(patient.user.name ?? "P")}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-lg">{patient.user.name}</p>
              <p className="text-sm text-muted-foreground">{patient.user.email}</p>
              <div className="flex gap-2 mt-1 flex-wrap">
                {patient.bloodGroup && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">{patient.bloodGroup}</span>}
                {patient.gender && <span className="text-xs bg-muted px-2 py-0.5 rounded-full capitalize">{patient.gender.toLowerCase()}</span>}
                <StatusBadge status={patient.category} />
              </div>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 text-xs text-muted-foreground">
            {patient.phone && <span>📞 {patient.phone}</span>}
            {patient.dateOfBirth && <span>🎂 {formatDate(patient.dateOfBirth)}</span>}
            {patient.address && <span>📍 {patient.address}</span>}
            {patient.emergencyContactName && <span>🆘 {patient.emergencyContactName} · {patient.emergencyContactPhone}</span>}
            {patient.allergies.length > 0 && <span>⚠️ {patient.allergies.join(", ")}</span>}
          </div>
        </CardContent>
      </Card>

      {/* Appointments with Booking IDs */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1">
          <Calendar className="h-3 w-3" /> Appointments ({patient.appointments.length})
        </p>
        <div className="space-y-2">
          {patient.appointments.length === 0
            ? <p className="text-sm text-muted-foreground">No appointments</p>
            : patient.appointments.map((appt) => (
              <div key={appt.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium">Dr. {appt.doctor.user.name}</p>
                    <span className="text-xs text-muted-foreground">· {appt.doctor.specialization}</span>
                    <StatusBadge status={appt.status} />
                  </div>
                  <div className="flex gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                    <span>{formatDateTime(appt.scheduledAt)}</span>
                    {appt.bookingId && (
                      <span className="flex items-center gap-0.5 font-mono bg-muted px-1.5 py-0.5 rounded">
                        <Hash className="h-2.5 w-2.5" />{appt.bookingId.slice(0, 12).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          }
        </div>
      </div>

      {/* Ward Admissions */}
      {patient.wardAdmissions.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1">
            <Bed className="h-3 w-3" /> Ward Admissions ({patient.wardAdmissions.length})
          </p>
          <div className="space-y-2">
            {patient.wardAdmissions.map((adm) => (
              <div key={adm.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{adm.room.ward.name} · Room {adm.room.roomNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(adm.admittedAt)}{adm.dischargedAt ? ` → ${formatDate(adm.dischargedAt)}` : " · Currently admitted"}
                  </p>
                </div>
                <StatusBadge status={adm.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Operations */}
      {patient.operations.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1">
            <Scissors className="h-3 w-3" /> Operations ({patient.operations.length})
          </p>
          <div className="space-y-2">
            {patient.operations.map((op) => (
              <div key={op.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{op.title}</p>
                  <p className="text-xs text-muted-foreground">Dr. {op.doctor.user.name} · {formatDateTime(op.scheduledAt)}</p>
                </div>
                <StatusBadge status={op.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Medical Records */}
      <div>
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1">
          <FileText className="h-3 w-3" /> Medical Records ({patient.records.length})
        </p>
        <div className="space-y-2">
          {patient.records.length === 0
            ? <p className="text-sm text-muted-foreground">No medical records</p>
            : patient.records.map((rec) => (
              <div key={rec.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium">{rec.title}</p>
                    <StatusBadge status={rec.type} />
                    {rec.hospitalName && (
                      <span className="text-xs bg-cyan-100 text-cyan-700 px-1.5 py-0.5 rounded-full">{rec.hospitalName}</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(rec.recordedAt)}
                    {rec.doctor && ` · Dr. ${rec.doctor.user.name}`}
                    {rec.bookingId && ` · Booking: ${rec.bookingId.slice(0, 10).toUpperCase()}`}
                  </p>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
