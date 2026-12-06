import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { OperationStatusButton } from "@/modules/hospital/operation-status-button";
import { Scissors, Plus } from "lucide-react";
import { formatDateTime, getInitials } from "@/utils/helpers";

export default async function HospitalOperationsPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const operations = await prisma.operation.findMany({
    include: {
      patient: { include: { user: true } },
      doctor: { include: { user: true } },
    },
    orderBy: { scheduledAt: "desc" },
  });

  const today = new Date();
  const todayOps = operations.filter((o) => new Date(o.scheduledAt).toDateString() === today.toDateString());
  const upcoming = operations.filter((o) => new Date(o.scheduledAt) > today && new Date(o.scheduledAt).toDateString() !== today.toDateString());
  const past = operations.filter((o) => new Date(o.scheduledAt) < today && new Date(o.scheduledAt).toDateString() !== today.toDateString());

  function OpCard({ op }: { op: typeof operations[0] }) {
    return (
      <div className="flex items-center gap-3 rounded-xl border p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
          <Scissors className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold">{op.title}</p>
            <StatusBadge status={op.status} />
          </div>
          <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Avatar className="h-4 w-4">
                <AvatarFallback className="text-[8px] bg-blue-100 text-blue-700">{getInitials(op.patient.user.name ?? "P")}</AvatarFallback>
              </Avatar>
              {op.patient.user.name}
            </span>
            <span>Dr. {op.doctor.user.name}</span>
            <span>{op.doctor.specialization}</span>
            <span>{formatDateTime(op.scheduledAt)}</span>
            <span>{op.duration} min</span>
          </div>
          {op.description && <p className="text-xs text-muted-foreground mt-0.5 italic">{op.description}</p>}
        </div>
        <OperationStatusButton operationId={op.id} currentStatus={op.status} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations"
        description={`${operations.length} total · ${todayOps.length} today`}
        action={
          <Button asChild size="sm">
            <Link href="/hospital/operations/new"><Plus className="h-4 w-4 mr-1" />Schedule Operation</Link>
          </Button>
        }
      />

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">Today ({todayOps.length})</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
          <TabsTrigger value="past">History ({past.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4 space-y-3">
          {todayOps.length === 0
            ? <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No operations today</CardContent></Card>
            : todayOps.map((op) => <OpCard key={op.id} op={op} />)
          }
        </TabsContent>

        <TabsContent value="upcoming" className="mt-4 space-y-3">
          {upcoming.length === 0
            ? <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No upcoming operations</CardContent></Card>
            : upcoming.map((op) => <OpCard key={op.id} op={op} />)
          }
        </TabsContent>

        <TabsContent value="past" className="mt-4 space-y-3">
          {past.length === 0
            ? <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No past operations</CardContent></Card>
            : past.map((op) => <OpCard key={op.id} op={op} />)
          }
        </TabsContent>
      </Tabs>
    </div>
  );
}
