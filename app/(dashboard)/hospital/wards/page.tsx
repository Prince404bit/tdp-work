import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { wardRepository } from "@/repositories/ward.repository";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AdmitPatientButton } from "@/modules/hospital/admit-patient-button";
import { Bed, Siren, Stethoscope } from "lucide-react";
import { formatDate, getInitials } from "@/utils/helpers";
import type { WardType } from "@prisma/client";

const WARD_CONFIG = {
  ICU:       { label: "ICU Ward",       icon: Bed,         avatar: "bg-violet-100 text-violet-700", border: "border-l-4 border-l-violet-500" },
  NORMAL:    { label: "Normal Ward",    icon: Stethoscope, avatar: "bg-blue-100 text-blue-700",    border: "border-l-4 border-l-blue-500" },
  EMERGENCY: { label: "Emergency Ward", icon: Siren,       avatar: "bg-red-100 text-red-700",      border: "border-l-4 border-l-red-500" },
} as const;

export default async function HospitalWardsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const { type } = await searchParams;
  const [allWards, allPatients] = await Promise.all([
    wardRepository.findAllWithRooms(),
    prisma.patient.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } }),
  ]);

  const totalAdmitted = allWards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
  const defaultTab = (["ICU", "NORMAL", "EMERGENCY"].includes(type ?? "") ? type : "ICU") as WardType;

  const patientList = allPatients.map((p) => ({ id: p.id, user: { name: p.user.name } }));

  function WardRooms({ wardType }: { wardType: WardType }) {
    const wards = allWards.filter((w) => w.type === wardType);
    const cfg = WARD_CONFIG[wardType];
    const admitted = wards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);

    if (wards.length === 0) {
      return (
        <div className="flex flex-col items-center py-16 text-center">
          <Bed className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground">No {cfg.label.toLowerCase()} configured</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{admitted} patients currently admitted</p>
        {wards.map((ward) => (
          <Card key={ward.id} className={cfg.border}>
            <CardContent className="pt-4">
              <p className="text-sm font-semibold mb-3">{ward.name}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ward.rooms.map((room) => {
                  const available = room.capacity - room.admissions.length;
                  return (
                    <div key={room.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold">Room {room.roomNumber}</span>
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${available > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                          {available > 0 ? `${available} free` : "Full"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">Floor {room.floor} · {room.admissions.length}/{room.capacity} beds</p>

                      {room.admissions.length === 0
                        ? <p className="text-xs text-muted-foreground italic">Vacant</p>
                        : room.admissions.map((adm) => (
                          <div key={adm.id} className="flex items-center gap-2 mt-2 rounded-lg bg-muted/40 p-2">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback className={`text-[10px] ${cfg.avatar}`}>
                                {getInitials(adm.patient.user.name ?? "P")}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{adm.patient.user.name}</p>
                              <p className="text-[10px] text-muted-foreground font-mono">{adm.patient.id.slice(0, 8).toUpperCase()}</p>
                              <p className="text-[10px] text-muted-foreground">Since {formatDate(adm.admittedAt)}</p>
                            </div>
                            <StatusBadge status={adm.status} />
                          </div>
                        ))
                      }

                      {available > 0 && (
                        <AdmitPatientButton
                          roomId={room.id}
                          wardType={wardType}
                          patients={patientList}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Ward Management" description={`${allWards.length} wards · ${totalAdmitted} patients admitted`} />

      <Tabs defaultValue={defaultTab}>
        <TabsList>
          {(["ICU", "NORMAL", "EMERGENCY"] as WardType[]).map((t) => {
            const wards = allWards.filter((w) => w.type === t);
            const count = wards.reduce((s, w) => s + w.rooms.reduce((rs, r) => rs + r.admissions.length, 0), 0);
            return (
              <TabsTrigger key={t} value={t}>
                {WARD_CONFIG[t].label} ({count})
              </TabsTrigger>
            );
          })}
        </TabsList>
        {(["ICU", "NORMAL", "EMERGENCY"] as WardType[]).map((t) => (
          <TabsContent key={t} value={t} className="mt-4">
            <WardRooms wardType={t} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
