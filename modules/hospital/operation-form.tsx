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
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  patientId: z.string().min(1, "Patient required"),
  doctorId: z.string().min(1, "Doctor required"),
  title: z.string().min(2, "Operation title required"),
  description: z.string().optional(),
  scheduledAt: z.string().min(1, "Date & time required"),
  duration: z.number().int().min(15),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

type Patient = { id: string; user: { name: string | null } };
type Doctor = { id: string; user: { name: string | null }; specialization: string };

export function OperationForm({ patients, doctors }: { patients: Patient[]; doctors: Doctor[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(schema) as import("react-hook-form").Resolver<FormData>,
    defaultValues: { duration: 60 },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    try {
      const res = await fetch("/api/hospital/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, scheduledAt: new Date(data.scheduledAt).toISOString() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error("Error", json.error ?? "Failed to create operation");
        return;
      }
      toast.success("Operation scheduled");
      router.push("/hospital/operations");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const selectClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <Card>
      <CardContent className="pt-5">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Patient *</Label>
            <select {...form.register("patientId")} className={selectClass}>
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.user.name} · {p.id.slice(0, 8).toUpperCase()}</option>
              ))}
            </select>
            {form.formState.errors.patientId && <p className="text-xs text-destructive">{form.formState.errors.patientId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Operating Doctor *</Label>
            <select {...form.register("doctorId")} className={selectClass}>
              <option value="">Select doctor</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>Dr. {d.user.name} — {d.specialization}</option>
              ))}
            </select>
            {form.formState.errors.doctorId && <p className="text-xs text-destructive">{form.formState.errors.doctorId.message}</p>}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Operation Title *</Label>
            <Input {...form.register("title")} placeholder="e.g. Appendectomy, Knee Replacement" />
            {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Description</Label>
            <Input {...form.register("description")} placeholder="Brief description of the procedure" />
          </div>

          <div className="space-y-1.5">
            <Label>Scheduled Date & Time *</Label>
            <Input {...form.register("scheduledAt")} type="datetime-local" />
            {form.formState.errors.scheduledAt && <p className="text-xs text-destructive">{form.formState.errors.scheduledAt.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Duration (minutes)</Label>
            <Input {...form.register("duration")} type="number" min={15} placeholder="60" />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Notes</Label>
            <Input {...form.register("notes")} placeholder="Pre-op notes, special requirements" />
          </div>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Scheduling..." : "Schedule Operation"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
