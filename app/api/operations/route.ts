import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { operationRepository } from "@/repositories/operation.repository";
import { doctorRepository } from "@/repositories/doctor.repository";
import { ok, created, unauthorized, forbidden, badRequest, serverError, paginate } from "@/utils/api-response";
import { paginationSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();

    const { searchParams } = req.nextUrl;
    const parsed = paginationSchema.safeParse({ page: searchParams.get("page"), pageSize: searchParams.get("pageSize") });
    const page = parsed.success ? parsed.data.page : 1;
    const pageSize = parsed.success ? parsed.data.pageSize : 10;

    if (session.user.role === "DOCTOR") {
      const doctor = await doctorRepository.findByUserId(session.user.id);
      if (!doctor) return badRequest("Doctor profile not found");
      const todayOnly = searchParams.get("today") === "true";
      if (todayOnly) {
        const data = await operationRepository.findTodayByDoctor(doctor.id);
        return ok(data);
      }
      const [data, total] = await operationRepository.findByDoctor(doctor.id, page, pageSize);
      return paginate(data, total, page, pageSize);
    }

    if (session.user.role === "ADMIN" || session.user.role === "HOSPITAL") {
      const [data, total] = await operationRepository.findAll(page, pageSize);
      return paginate(data, total, page, pageSize);
    }

    if (session.user.role === "PATIENT") {
      const patientId = searchParams.get("patientId");
      if (!patientId) return badRequest("patientId required");
      const data = await operationRepository.findByPatient(patientId);
      return ok(data);
    }

    return forbidden();
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN" && session.user.role !== "DOCTOR" && session.user.role !== "HOSPITAL") return forbidden();

    const body = await req.json();
    const { patientId, doctorId, title, description, scheduledAt, duration, notes } = body;
    if (!patientId || !doctorId || !scheduledAt || !title) {
      return badRequest("patientId, doctorId, scheduledAt, title required");
    }

    const operation = await operationRepository.create({
      patientId,
      doctorId,
      title,
      description,
      scheduledAt: new Date(scheduledAt),
      duration,
      notes,
    });
    return created(operation);
  } catch (e) {
    return serverError(e);
  }
}
