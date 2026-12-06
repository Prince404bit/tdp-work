"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  gender: z.string().optional(),
  bloodGroup: z.string().optional(),
  dateOfBirth: z.string().optional(),
  allergies: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  address: z.string().optional(),
  hospitalName: z.string().optional(),
  doctorId: z.string().optional(),
  roomId: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

type Doctor = { id: string; user: { name: string | null }; specialization: string };
type Room = { id: string; roomNumber: string; floor: number; ward: { name: string; type: string } };

export function PatientRegistrationForm({ doctors, rooms }: { doctors: Doctor[]; rooms: Room[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const form = useForm<FormData>({ resolver: zodResolver(schema) });

  async function submit(category: string) {
    const valid = await form.trigger(["name", "email"]);
    if (!valid) return;
    const data = form.getValues();
    setLoading(true);
    try {
      const res = await fetch("/api/hospital/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, category }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error("Error", json.error ?? "Registration failed");
        return;
      }
      toast.success("Patient registered", `Global ID: ${(json.data.globalPatientId as string ?? json.data.patientId).slice(0, 8).toUpperCase()}${json.data.hospitalPatientId ? ` · Hospital ID: ${json.data.hospitalPatientId}` : ""}`);
      router.push("/hospital/patients");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const icuRooms = rooms.filter((r) => r.ward.type === "ICU");
  const normalRooms = rooms.filter((r) => r.ward.type === "NORMAL");
  const emergencyRooms = rooms.filter((r) => r.ward.type === "EMERGENCY");

  const selectClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  const SharedFields = () => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label>Full Name *</Label>
        <Input {...form.register("name")} placeholder="Patient full name" />
        {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Email *</Label>
        <Input {...form.register("email")} type="email" placeholder="patient@email.com" />
        {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>Phone</Label>
        <Input {...form.register("phone")} placeholder="+1 234 567 8900" />
      </div>
      <div className="space-y-1.5">
        <Label>Date of Birth</Label>
        <Input {...form.register("dateOfBirth")} type="date" />
      </div>
      <div className="space-y-1.5">
        <Label>Gender</Label>
        <select {...form.register("gender")} className={selectClass}>
          <option value="">Select gender</option>
          <option value="MALE">Male</option>
          <option value="FEMALE">Female</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label>Blood Group</Label>
        <select {...form.register("bloodGroup")} className={selectClass}>
          <option value="">Select blood group</option>
          {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((bg) => (
            <option key={bg} value={bg}>{bg}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label>Emergency Contact Name</Label>
        <Input {...form.register("emergencyContactName")} placeholder="Contact name" />
      </div>
      <div className="space-y-1.5">
        <Label>Emergency Contact Phone</Label>
        <Input {...form.register("emergencyContactPhone")} placeholder="+1 234 567 8900" />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label>Address</Label>
        <Input {...form.register("address")} placeholder="Patient address" />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label>Hospital Name</Label>
        <Input {...form.register("hospitalName")} placeholder="e.g. City General Hospital" />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label>Allergies (comma separated)</Label>
        <Input {...form.register("allergies")} placeholder="Penicillin, Aspirin" />
      </div>
    </div>
  );

  return (
    <Tabs defaultValue="normal">
      <TabsList className="mb-6">
        <TabsTrigger value="normal">Normal Registration</TabsTrigger>
        <TabsTrigger value="emergency">Emergency Registration</TabsTrigger>
      </TabsList>

      <TabsContent value="normal">
        <Card>
          <CardContent className="pt-5 space-y-6">
            <SharedFields />
            <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
              <div className="space-y-1.5">
                <Label>Assign Doctor</Label>
                <select {...form.register("doctorId")} className={selectClass}>
                  <option value="">Select doctor (optional)</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>Dr. {d.user.name} — {d.specialization}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Assign Room (Normal Ward)</Label>
                <select {...form.register("roomId")} className={selectClass}>
                  <option value="">Outpatient — no room</option>
                  {normalRooms.map((r) => (
                    <option key={r.id} value={r.id}>Room {r.roomNumber} · Floor {r.floor} · {r.ward.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Notes</Label>
                <Input {...form.register("notes")} placeholder="Additional notes" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => submit("NORMAL_VISIT")} disabled={loading}>
                Register as Outpatient
              </Button>
              <Button onClick={() => submit("NORMAL_WARD")} disabled={loading}>
                Admit to Normal Ward
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="emergency">
        <Card className="border-red-200">
          <CardContent className="pt-5 space-y-6">
            <SharedFields />
            <div className="grid gap-4 sm:grid-cols-2 border-t border-red-100 pt-4">
              <div className="space-y-1.5">
                <Label>Assign Doctor</Label>
                <select {...form.register("doctorId")} className={selectClass}>
                  <option value="">Select doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>Dr. {d.user.name} — {d.specialization}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Assign Room</Label>
                <select {...form.register("roomId")} className={selectClass}>
                  <option value="">No room yet</option>
                  {icuRooms.map((r) => (
                    <option key={r.id} value={r.id}>ICU Room {r.roomNumber} · Floor {r.floor}</option>
                  ))}
                  {emergencyRooms.map((r) => (
                    <option key={r.id} value={r.id}>Emergency Room {r.roomNumber} · Floor {r.floor}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Emergency Notes</Label>
                <Input {...form.register("notes")} placeholder="Chief complaint, condition, vitals" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={() => submit("EMERGENCY")} disabled={loading} className="bg-red-600 hover:bg-red-700">
                Register Emergency Patient
              </Button>
              <Button onClick={() => submit("ICU")} disabled={loading} className="bg-violet-600 hover:bg-violet-700">
                Admit to ICU
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
