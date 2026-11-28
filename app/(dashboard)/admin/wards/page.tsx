import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { wardRepository } from "@/repositories/ward.repository";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bed, Siren, Stethoscope } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";

const WARD_ICON = { ICU: Bed, NORMAL: Stethoscope, EMERGENCY: Siren } as const;
const WARD_COLOR = {
  ICU: "bg-violet-100 text-violet-700",
  NORMAL: "bg-blue-100 text-blue-700",
  EMERGENCY: "bg-red-100 text-red-700",
} as const;

export default async function AdminWardsPage() {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") redirect("/login");

  const wards = await wardRepository.findAllWithRooms();
  const totalAdmitted = wards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Ward Management" description={`${wards.length} wards · ${totalAdmitted} patients admitted`} />

      {wards.length === 0 && (
        <div className="flex flex-col items-center py-16 text-center">
          <Bed className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No wards configured yet</p>
        </div>
      )}

      {wards.map((ward) => {
        const Icon = WARD_ICON[ward.type] ?? Bed;
        const colorClass = WARD_COLOR[ward.type] ?? "bg-muted text-muted-foreground";
        const admitted = ward.rooms.reduce((s, r) => s + r.admissions.length, 0);

        return (
          <Card key={ward.id}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3 mb-4">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${colorClass}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold">{ward.name}</p>
                  <p className="text-xs text-muted-foreground">{ward.type} · {admitted} admitted · {ward.rooms.length} rooms</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ward.rooms.map((room) => (
                  <div key={room.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold">Room {room.roomNumber}</span>
                      <span className="text-xs text-muted-foreground">
                        {room.admissions.length}/{room.capacity} beds
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">Floor {room.floor}</p>
                    {room.admissions.length === 0
                      ? <p className="text-xs text-muted-foreground italic">Vacant</p>
                      : room.admissions.map((adm) => (
                        <div key={adm.id} className="flex items-center gap-2 mt-1.5">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className={`text-[10px] ${colorClass}`}>
                              {getInitials(adm.patient.user.name ?? "P")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{adm.patient.user.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              Admitted {formatDate(adm.admittedAt)} · <span className="font-mono">{adm.patient.id.slice(0, 8).toUpperCase()}</span>
                            </p>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
