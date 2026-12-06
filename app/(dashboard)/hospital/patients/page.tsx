import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, Plus, ArrowRight } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function HospitalPatientsPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const patients = await prisma.patient.findMany({
    include: {
      user: true,
      hospitalRecords: true,
      wardAdmissions: {
        where: { status: "ADMITTED" },
        include: { room: { include: { ward: true } } },
        take: 1,
        orderBy: { admittedAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const admitted = patients.filter((p) => p.wardAdmissions.length > 0);
  const visiting = patients.filter((p) => p.wardAdmissions.length === 0);

  function PatientCard({ p }: { p: typeof patients[0] }) {
    const adm = p.wardAdmissions[0];
    const hospRecord = p.hospitalRecords[0];
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback className={`font-semibold text-xs ${adm ? "bg-violet-100 text-violet-700" : "bg-blue-100 text-blue-700"}`}>
                {getInitials(p.user.name ?? "P")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{p.user.name}</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                  G: {(p.globalPatientId ?? p.id).slice(0, 10).toUpperCase()}
                </span>
                {hospRecord && (
                  <span className="text-[10px] font-mono bg-cyan-50 text-cyan-700 px-1.5 py-0.5 rounded">
                    H: {hospRecord.hospitalPatientId}
                  </span>
                )}
              </div>
              {adm && (
                <p className="text-xs text-muted-foreground mt-1">
                  {adm.room.ward.name} · Room {adm.room.roomNumber} · Since {formatDate(adm.admittedAt)}
                </p>
              )}
              <div className="flex items-center gap-2 mt-1.5">
                <StatusBadge status={p.category} />
                {p.bloodGroup && <span className="text-xs bg-red-50 text-red-700 px-1.5 py-0.5 rounded-full font-semibold">{p.bloodGroup}</span>}
              </div>
            </div>
            <Button asChild variant="ghost" size="sm" className="h-7 w-7 p-0 shrink-0">
              <Link href={`/hospital/patients/${p.id}`}><ArrowRight className="h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Patients"
        description={`${patients.length} registered · ${admitted.length} admitted · ${visiting.length} outpatient`}
        action={
          <Button asChild size="sm">
            <Link href="/hospital/register"><Plus className="h-4 w-4 mr-1" />Register Patient</Link>
          </Button>
        }
      />

      {admitted.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Currently Admitted ({admitted.length})</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {admitted.map((p) => <PatientCard key={p.id} p={p} />)}
          </div>
        </div>
      )}

      {visiting.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Outpatients ({visiting.length})</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visiting.map((p) => <PatientCard key={p.id} p={p} />)}
          </div>
        </div>
      )}

      {patients.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Users className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No patients registered</p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/hospital/register">Register First Patient</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
