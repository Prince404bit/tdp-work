import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/page-header";
import { PatientRegistrationForm } from "@/modules/hospital/patient-registration-form";

export default async function HospitalRegisterPage() {
  const session = await auth();
  if (!session || session.user.role !== "HOSPITAL") redirect("/login");

  const [doctors, wards] = await Promise.all([
    prisma.doctor.findMany({
      where: { isVerified: true },
      include: { user: true },
      orderBy: { specialization: "asc" },
    }),
    prisma.ward.findMany({
      include: {
        rooms: {
          include: {
            admissions: { where: { status: "ADMITTED" } },
          },
          orderBy: { roomNumber: "asc" },
        },
      },
    }),
  ]);

  // Only show rooms that have available capacity
  const rooms = wards.flatMap((w) =>
    w.rooms
      .filter((r) => r.admissions.length < r.capacity)
      .map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        floor: r.floor,
        ward: { name: w.name, type: w.type as string },
      }))
  );

  const doctorList = doctors.map((d) => ({
    id: d.id,
    user: { name: d.user.name },
    specialization: d.specialization,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Register Patient"
        description="Register a new normal or emergency patient"
      />
      <PatientRegistrationForm doctors={doctorList} rooms={rooms} />
    </div>
  );
}
