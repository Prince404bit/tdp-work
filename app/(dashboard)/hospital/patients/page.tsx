import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

export default async function HospitalPatientsPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const patients = await prisma.patient.findMany({
    include: {
      user: true,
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Patients"
        description={`${patients.length} registered · ${admitted.length} admitted · ${visiting.length} outpatient`}
      />

      {admitted.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Currently Admitted ({admitted.length})</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {admitted.map((p) => {
              const adm = p.wardAdmissions[0];
              return (
                <Card key={p.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-violet-100 text-violet-700 font-semibold text-xs">
                          {getInitials(p.user.name ?? "P")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{p.user.name}</p>
                        <p className="text-xs font-mono text-muted-foreground">{p.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                      <StatusBadge status={adm.category} />
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>{adm.room.ward.name} · Room {adm.room.roomNumber}</p>
                      <p>Since {formatDate(adm.admittedAt)}</p>
                      {p.bloodGroup && <p>Blood: {p.bloodGroup}</p>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {visiting.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Outpatients ({visiting.length})</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visiting.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold text-xs">
                      {getInitials(p.user.name ?? "P")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{p.user.name}</p>
                    <p className="text-xs font-mono text-muted-foreground">{p.id.slice(0, 8).toUpperCase()}</p>
                    <div className="flex gap-2 mt-1">
                      {p.bloodGroup && <span className="text-xs bg-muted rounded px-1.5 py-0.5 font-semibold">{p.bloodGroup}</span>}
                      {p.gender && <span className="text-xs text-muted-foreground capitalize">{p.gender.toLowerCase()}</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {patients.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Users className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No patients registered</p>
        </div>
      )}
    </div>
  );
}
