import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ok, created, unauthorized, forbidden, badRequest, serverError } from "@/utils/api-response";

function generateHospitalPatientId(hospitalName: string): string {
  const prefix = hospitalName.replace(/\s+/g, "").slice(0, 3).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "HOSPITAL" && session.user.role !== "ADMIN") return forbidden();

    const patientId = req.nextUrl.searchParams.get("patientId");
    if (!patientId) return badRequest("patientId required");

    const records = await prisma.hospitalPatientRecord.findMany({
      where: { patientId },
      orderBy: { createdAt: "desc" },
    });

    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      include: { user: true },
    });

    return ok({ patient, hospitalRecords: records });
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "HOSPITAL" && session.user.role !== "ADMIN") return forbidden();

    const body = await req.json();
    const { patientId, hospitalName } = body;
    if (!patientId || !hospitalName) return badRequest("patientId and hospitalName required");

    // Check if record already exists for this hospital
    const existing = await prisma.hospitalPatientRecord.findUnique({
      where: { patientId_hospitalName: { patientId, hospitalName } },
    });

    if (existing) return ok(existing);

    const hospitalPatientId = generateHospitalPatientId(hospitalName);

    const record = await prisma.hospitalPatientRecord.create({
      data: { patientId, hospitalName, hospitalPatientId },
    });

    return created(record);
  } catch (e) {
    return serverError(e);
  }
}
