import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok, unauthorized, forbidden, serverError } from "@/utils/api-response";

export async function GET() {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "HOSPITAL" && session.user.role !== "ADMIN") return forbidden();

    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

    const [doctors, todayDuties, todayOps, wardAdmissions, todayAppointments] = await Promise.all([
      prisma.doctor.findMany({
        where: { isVerified: true },
        include: { user: true },
      }),
      prisma.dailyDuty.findMany({
        where: { date: { gte: todayStart, lte: todayEnd }, doctorId: { not: null } },
        select: { doctorId: true, shift: true, department: true },
      }),
      prisma.operation.findMany({
        where: {
          scheduledAt: { gte: todayStart, lte: todayEnd },
          status: { in: ["SCHEDULED", "IN_PROGRESS"] },
        },
        include: { patient: { include: { user: true } } },
      }),
      prisma.wardAdmission.findMany({
        where: { status: "ADMITTED" },
        include: { room: true },
      }),
      prisma.appointment.findMany({
        where: {
          scheduledAt: { gte: todayStart, lte: todayEnd },
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        select: { doctorId: true, patientId: true },
      }),
    ]);

    const dutyMap = Object.fromEntries(todayDuties.map((d) => [d.doctorId!, d]));
    const opMap = Object.fromEntries(todayOps.map((o) => [o.doctorId, o]));
    const admissionRoomMap = Object.fromEntries(wardAdmissions.map((a) => [a.patientId, a.room]));

    const deptMap: Record<string, {
      name: string;
      patientCount: number;
      doctors: {
        id: string;
        name: string;
        qualification: string | null;
        licenseNumber: string;
        phone: string | null;
        yearsExperience: number | null;
        availabilityStatus: string;
        shift: string | null;
        roomNumber: string | null;
        operatingPatient: string | null;
        operationTitle: string | null;
        operationStatus: string | null;
      }[];
    }> = {};

    for (const doc of doctors) {
      const dept = doc.specialization;
      if (!deptMap[dept]) deptMap[dept] = { name: dept, patientCount: 0, doctors: [] };

      const duty = dutyMap[doc.id];
      const op = opMap[doc.id];

      let availabilityStatus = "OFF_DUTY";
      if (op?.status === "IN_PROGRESS") {
        availabilityStatus = "UNAVAILABLE";
      } else if (duty) {
        availabilityStatus = "ON_DUTY";
      } else {
        const hasAppts = todayAppointments.some((a) => a.doctorId === doc.id);
        availabilityStatus = hasAppts ? "AVAILABLE" : "OFF_DUTY";
      }

      const docPatientIds = todayAppointments.filter((a) => a.doctorId === doc.id).map((a) => a.patientId);
      const room = docPatientIds.map((pid) => admissionRoomMap[pid]).find(Boolean);

      deptMap[dept].doctors.push({
        id: doc.id,
        name: doc.user.name ?? "",
        qualification: doc.qualification,
        licenseNumber: doc.licenseNumber,
        phone: doc.phone,
        yearsExperience: doc.yearsExperience,
        availabilityStatus,
        shift: duty?.shift ?? null,
        roomNumber: room?.roomNumber ?? null,
        operatingPatient: op ? op.patient.user.name : null,
        operationTitle: op?.title ?? null,
        operationStatus: op?.status ?? null,
      });
    }

    for (const appt of todayAppointments) {
      const doc = doctors.find((d) => d.id === appt.doctorId);
      if (doc && deptMap[doc.specialization]) {
        deptMap[doc.specialization].patientCount++;
      }
    }

    return ok(Object.values(deptMap));
  } catch (e) {
    return serverError(e);
  }
}
