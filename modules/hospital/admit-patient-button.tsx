"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Bed } from "lucide-react";

type Patient = { id: string; user: { name: string | null } };

export function AdmitPatientButton({
  roomId,
  wardType,
  patients,
}: {
  roomId: string;
  wardType: string;
  patients: Patient[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const category =
    wardType === "ICU" ? "ICU" : wardType === "EMERGENCY" ? "EMERGENCY" : "NORMAL_WARD";

  async function admit() {
    if (!patientId) { toast.error("Select a patient"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/wards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "admit", patientId, roomId, category, notes }),
      });
      const json = await res.json();
      if (!res.ok) { toast.error("Error", json.error ?? "Admission failed"); return; }
      toast.success("Patient admitted");
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const selectClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm";

  if (!open) {
    return (
      <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setOpen(true)}>
        <Bed className="h-3 w-3 mr-1" />Admit
      </Button>
    );
  }

  return (
    <div className="mt-3 rounded-lg border bg-muted/30 p-3 space-y-3">
      <div className="space-y-1.5">
        <Label className="text-xs">Select Patient</Label>
        <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className={selectClass}>
          <option value="">Choose patient...</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{p.user.name} · {p.id.slice(0, 8).toUpperCase()}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Notes</Label>
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Admission notes" className="h-8 text-xs" />
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={admit} disabled={loading} className="text-xs h-7">
          {loading ? "Admitting..." : "Confirm"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)} className="text-xs h-7">Cancel</Button>
      </div>
    </div>
  );
}
