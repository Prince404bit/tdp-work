import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { created, unauthorized, forbidden, badRequest, serverError } from "@/utils/api-response";
import bcrypt from "bcryptjs";
import type { PatientCategory } from "@prisma/client";

function generateHospitalPatientId(hospitalName: string): string {
  const prefix = hospitalName.replace(/\s+/g, "").slice(0, 3).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "HOSPITAL" && session.user.role !== "ADMIN") return forbidden();

    const body = await req.json();
    const {
      name, email, phone, gender, bloodGroup, dateOfBirth,
      allergies, emergencyContactName, emergencyContactPhone,
      address, category, doctorId, roomId, notes, hospitalName,
    } = body;

    if (!name || !email || !category) return badRequest("name, email, category required");
    if (!["NORMAL_VISIT", "NORMAL_WARD", "ICU", "EMERGENCY"].includes(category)) {
      return badRequest("Invalid category");
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) return badRequest("A user with this email already exists");

    const tempPassword = await bcrypt.hash("Patient@123456", 12);

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase().trim(),
        password: tempPassword,
        role: "PATIENT",
        patient: {
          create: {
            phone,
            gender,
            bloodGroup,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
            allergies: allergies ? allergies.split(",").map((a: string) => a.trim()).filter(Boolean) : [],
            emergencyContactName,
            emergencyContactPhone,
            address,
            category: category as PatientCategory,
          },
        },
      },
      include: { patient: true },
    });

    const patient = user.patient!;

    // Create appointment if doctorId provided
    if (doctorId) {
      await prisma.appointment.create({
        data: {
          patientId: patient.id,
          doctorId,
          scheduledAt: new Date(),
          status: category === "EMERGENCY" ? "CONFIRMED" : "PENDING",
          reason: category === "EMERGENCY" ? "Emergency admission" : "Hospital registration",
        },
      });
    }

    // Admit to ward/room if roomId provided
    if (roomId && (category === "ICU" || category === "NORMAL_WARD" || category === "EMERGENCY")) {
      await prisma.wardAdmission.create({
        data: {
          patientId: patient.id,
          roomId,
          category: category as PatientCategory,
          notes,
          status: "ADMITTED",
        },
      });
    }

    // Create hospital-specific patient record
    let hospitalPatientId: string | null = null;
    if (hospitalName) {
      const prefix = (hospitalName as string).replace(/\s+/g, "").slice(0, 3).toUpperCase();
      const timestamp = Date.now().toString(36).toUpperCase();
      const random = Math.random().toString(36).slice(2, 5).toUpperCase();
      hospitalPatientId = `${prefix}-${timestamp}-${random}`;
      await prisma.hospitalPatientRecord.create({
        data: { patientId: patient.id, hospitalName, hospitalPatientId },
      });
    }

    return created({
      patientId: patient.id,
      globalPatientId: patient.globalPatientId,
      userId: user.id,
      name: user.name,
      email: user.email,
      category,
      hospitalPatientId,
    });
  } catch (e) {
    return serverError(e);
  }
}
