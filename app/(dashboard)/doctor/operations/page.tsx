import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { doctorRepository } from "@/repositories/doctor.repository";
import { operationRepository } from "@/repositories/operation.repository";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Scissors } from "lucide-react";
import { formatDateTime } from "@/utils/helpers";

type Operation = Awaited<ReturnType<typeof operationRepository.findByDoctor>>[0][0];

function OperationCard({ op }: { op: Operation }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-4 hover:bg-accent/50 transition-colors">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
        <Scissors className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold">{op.patient.user.name}</p>
          <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
            {op.patient.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {op.operationType} · {formatDateTime(op.scheduledAt)}
          {op.wardAdmission?.room && ` · Room ${op.wardAdmission.room.roomNumber}`}
        </p>
        {op.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{op.notes}</p>}
      </div>
      <StatusBadge status={op.status} />
    </div>
  );
}

export default async function DoctorOperationsPage() {
  const session = await auth();
  if (!session || session.user.role !== "DOCTOR") redirect("/login");

  const doctor = await doctorRepository.findByUserId(session.user.id);
  if (!doctor) redirect("/doctor/profile");

  const [operations] = await operationRepository.findByDoctor(doctor.id, 1, 50);

  const today = new Date();
  const todayOps = operations.filter(
    (op) => new Date(op.scheduledAt).toDateString() === today.toDateString()
  );
  const upcomingOps = operations.filter(
    (op) => new Date(op.scheduledAt) > today && new Date(op.scheduledAt).toDateString() !== today.toDateString()
  );
  const pastOps = operations.filter(
    (op) => new Date(op.scheduledAt) < today && new Date(op.scheduledAt).toDateString() !== today.toDateString()
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations"
        description={`${operations.length} total operations assigned`}
      />

      {todayOps.length > 0 && (
        <Card>
          <CardContent className="pt-4 space-y-2">
            <p className="text-sm font-semibold text-muted-foreground mb-3">Today ({todayOps.length})</p>
            {todayOps.map((op) => <OperationCard key={op.id} op={op} />)}
          </CardContent>
        </Card>
      )}

      {upcomingOps.length > 0 && (
        <Card>
          <CardContent className="pt-4 space-y-2">
            <p className="text-sm font-semibold text-muted-foreground mb-3">Upcoming ({upcomingOps.length})</p>
            {upcomingOps.map((op) => <OperationCard key={op.id} op={op} />)}
          </CardContent>
        </Card>
      )}

      {pastOps.length > 0 && (
        <Card>
          <CardContent className="pt-4 space-y-2">
            <p className="text-sm font-semibold text-muted-foreground mb-3">Past ({pastOps.length})</p>
            {pastOps.map((op) => <OperationCard key={op.id} op={op} />)}
          </CardContent>
        </Card>
      )}

      {operations.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Scissors className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No operations assigned</p>
        </div>
      )}
    </div>
  );
}
