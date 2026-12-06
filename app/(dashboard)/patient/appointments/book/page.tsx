"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Spinner } from "@/components/shared/spinner";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Stethoscope, Calendar, Clock, ArrowLeft, CheckCircle, Search, Hash } from "lucide-react";
import { getInitials, formatCurrency } from "@/utils/helpers";
import { addDays, format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";

type Step = "location" | "department" | "doctor" | "slots" | "confirm" | "done";
type Doctor = {
  id: string; specialization: string; consultationFee: number | null;
  yearsExperience: number | null; qualification: string | null;
  isVerified: boolean; user: { name: string | null };
};
type Slot = { id: string; date: string; startTime: string; endTime: string };

const LOCATIONS = [
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
  "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose",
];

async function fetchDoctors(): Promise<Doctor[]> {
  const res = await fetch("/api/doctors?page=1&pageSize=200");
  const json = await res.json();
  return json.data ?? [];
}

async function fetchSlots(doctorId: string): Promise<Slot[]> {
  const from = new Date().toISOString();
  const to = addDays(new Date(), 30).toISOString();
  const res = await fetch(`/api/doctors/${doctorId}/slots?from=${from}&to=${to}&available=true`);
  const json = await res.json();
  return json.data ?? [];
}

export default function BookAppointmentPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>("location");
  const [location, setLocation] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [reason, setReason] = useState("");
  const [bookedData, setBookedData] = useState<{ bookingId?: string } | null>(null);

  const { data: allDoctors = [], isLoading: loadingDoctors } = useQuery({
    queryKey: ["doctors-all"],
    queryFn: fetchDoctors,
    enabled: step === "department" || step === "doctor",
  });

  const { data: slots = [], isLoading: loadingSlots } = useQuery({
    queryKey: ["slots", selectedDoctor?.id],
    queryFn: () => fetchSlots(selectedDoctor!.id),
    enabled: !!selectedDoctor && step === "slots",
  });

  const bookMutation = useMutation({
    mutationFn: async (data: { doctorId: string; slotId: string; scheduledAt: string; reason?: string; duration: number }) => {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Booking failed");
      return json;
    },
    onSuccess: (json) => {
      setBookedData(json.data);
      setStep("done");
    },
    onError: (e: Error) => toast.error("Booking failed", e.message),
  });

  const departments = [...new Set(allDoctors.map((d) => d.specialization))].sort();
  const deptDoctors = allDoctors.filter((d) => d.specialization === department);
  const groupedSlots = slots.reduce<Record<string, Slot[]>>((acc, s) => {
    const d = s.date.split("T")[0];
    if (!acc[d]) acc[d] = [];
    acc[d].push(s);
    return acc;
  }, {});
  const filteredLocations = LOCATIONS.filter((l) =>
    l.toLowerCase().includes(locationSearch.toLowerCase())
  );

  // ── DONE ────────────────────────────────────────────────────────────────────
  if (step === "done") {
    return (
      <div className="space-y-6 max-w-lg">
        <PageHeader title="Booking Confirmed!" />
        <Card className="border-emerald-200">
          <CardContent className="p-6 text-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 mx-auto">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <div>
              <p className="font-semibold text-lg">Appointment Booked</p>
              <p className="text-sm text-muted-foreground mt-1">
                Dr. {selectedDoctor?.user.name} · {selectedDoctor?.specialization}
              </p>
            </div>
            {selectedSlot && (
              <div className="rounded-xl bg-muted/50 p-4 text-sm space-y-1.5 text-left">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium">{location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{format(new Date(selectedSlot.date), "EEEE, MMM d, yyyy")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Time</span>
                  <span className="font-medium">{selectedSlot.startTime} – {selectedSlot.endTime}</span>
                </div>
              </div>
            )}
            {bookedData?.bookingId && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <p className="text-xs text-muted-foreground mb-1">Booking / Visit ID</p>
                <p className="font-mono font-bold text-blue-700 flex items-center justify-center gap-1 text-sm">
                  <Hash className="h-3.5 w-3.5" />
                  {bookedData.bookingId.slice(0, 16).toUpperCase()}
                </p>
              </div>
            )}
            <Button className="w-full" onClick={() => router.push("/patient/appointments")}>
              View My Appointments
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── CONFIRM ─────────────────────────────────────────────────────────────────
  if (step === "confirm" && selectedDoctor && selectedSlot) {
    return (
      <div className="space-y-6 max-w-lg">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setStep("slots")}><ArrowLeft className="h-4 w-4" /></Button>
          <PageHeader title="Confirm Appointment" />
        </div>
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold">
                  {getInitials(selectedDoctor.user.name ?? "DR")}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">Dr. {selectedDoctor.user.name}</p>
                <p className="text-sm text-muted-foreground">{selectedDoctor.specialization}</p>
              </div>
            </div>
            <div className="rounded-xl bg-muted/50 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Location</span>
                <span className="font-medium">{location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Department</span>
                <span className="font-medium">{department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium">{format(new Date(selectedSlot.date), "EEEE, MMM d, yyyy")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time</span>
                <span className="font-medium">{selectedSlot.startTime} – {selectedSlot.endTime}</span>
              </div>
              {selectedDoctor.consultationFee != null && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fee</span>
                  <span className="font-medium">{formatCurrency(Number(selectedDoctor.consultationFee))}</span>
                </div>
              )}
            </div>
            <FormField label="Reason for visit (optional)">
              <Textarea
                placeholder="Describe your symptoms or reason..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </FormField>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("slots")} className="flex-1">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back
              </Button>
              <Button
                onClick={() => bookMutation.mutate({
                  doctorId: selectedDoctor.id,
                  slotId: selectedSlot.id,
                  scheduledAt: new Date(`${selectedSlot.date.split("T")[0]}T${selectedSlot.startTime}`).toISOString(),
                  duration: 30,
                  reason: reason || undefined,
                })}
                disabled={bookMutation.isPending}
                className="flex-1"
              >
                {bookMutation.isPending ? <Spinner size="sm" /> : <><CheckCircle className="h-4 w-4 mr-2" />Confirm</>}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── SLOTS ───────────────────────────────────────────────────────────────────
  if (step === "slots" && selectedDoctor) {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setStep("doctor")}><ArrowLeft className="h-4 w-4" /></Button>
          <PageHeader title={`Dr. ${selectedDoctor.user.name}`} description={selectedDoctor.specialization} />
        </div>
        {loadingSlots ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : slots.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No available slots in the next 30 days</CardContent></Card>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedSlots).map(([date, daySlots]) => (
              <div key={date}>
                <p className="text-sm font-semibold mb-2">{format(new Date(date), "EEEE, MMMM d")}</p>
                <div className="flex flex-wrap gap-2">
                  {daySlots.map((slot) => (
                    <button
                      key={slot.id}
                      onClick={() => { setSelectedSlot(slot); setStep("confirm"); }}
                      className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium hover:border-primary hover:bg-primary/5 transition-colors"
                    >
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      {slot.startTime}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── DOCTOR ──────────────────────────────────────────────────────────────────
  if (step === "doctor") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setStep("department")}><ArrowLeft className="h-4 w-4" /></Button>
          <PageHeader title="Select Doctor" description={`${department} · ${location}`} />
        </div>
        {loadingDoctors ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : deptDoctors.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No doctors in this department</CardContent></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {deptDoctors.map((doctor) => (
              <Card
                key={doctor.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => { setSelectedDoctor(doctor); setStep("slots"); }}
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12 shrink-0">
                      <AvatarFallback className="bg-emerald-100 text-emerald-700 font-bold">
                        {getInitials(doctor.user.name ?? "DR")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm truncate">Dr. {doctor.user.name}</p>
                        <StatusBadge status={doctor.isVerified ? "VERIFIED" : "UNVERIFIED"} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{doctor.specialization}</p>
                      {doctor.qualification && <p className="text-xs text-muted-foreground">{doctor.qualification}</p>}
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        {doctor.yearsExperience != null && <span>{doctor.yearsExperience} yrs exp</span>}
                        {doctor.consultationFee != null && <span className="font-medium text-foreground">{formatCurrency(Number(doctor.consultationFee))}</span>}
                      </div>
                    </div>
                  </div>
                  <Button size="sm" className="w-full mt-4">
                    <Calendar className="h-3.5 w-3.5 mr-2" /> View Slots
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── DEPARTMENT ──────────────────────────────────────────────────────────────
  if (step === "department") {
    return (
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setStep("location")}><ArrowLeft className="h-4 w-4" /></Button>
          <PageHeader title="Select Department" description={location} />
        </div>
        {loadingDoctors ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : departments.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No departments available</CardContent></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept) => {
              const count = allDoctors.filter((d) => d.specialization === dept).length;
              return (
                <Card
                  key={dept}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => { setDepartment(dept); setStep("doctor"); }}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 shrink-0">
                      <Stethoscope className="h-5 w-5 text-cyan-700" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{dept}</p>
                      <p className="text-xs text-muted-foreground">{count} doctor{count !== 1 ? "s" : ""}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── LOCATION ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Book Appointment" description="Select your location to get started" />
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder="Search location..."
          value={locationSearch}
          onChange={(e) => setLocationSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {filteredLocations.map((loc) => (
          <Card
            key={loc}
            className="hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => { setLocation(loc); setStep("department"); }}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 shrink-0">
                <MapPin className="h-5 w-5 text-blue-700" />
              </div>
              <div>
                <p className="font-semibold text-sm">{loc}</p>
                <p className="text-xs text-muted-foreground">Available doctors</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
