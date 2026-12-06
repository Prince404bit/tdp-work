import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { operationRepository } from "@/repositories/operation.repository";
import { ok, created, unauthorized, forbidden, badRequest, serverError, paginate } from "@/utils/api-response";
import { paginationSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "HOSPITAL" && session.user.role !== "ADMIN") return forbidden();

    const { searchParams } = req.nextUrl;
    const parsed = paginationSchema.safeParse({ page: searchParams.get("page"), pageSize: searchParams.get("pageSize") });
    const page = parsed.success ? parsed.data.page : 1;
    const pageSize = parsed.success ? parsed.data.pageSize : 20;

    const [data, total] = await operationRepository.findAll(page, pageSize);
    return paginate(data, total, page, pageSize);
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
    const { patientId, doctorId, title, description, scheduledAt, duration, notes } = body;
    if (!patientId || !doctorId || !title || !scheduledAt) {
      return badRequest("patientId, doctorId, title, scheduledAt required");
    }

    const operation = await operationRepository.create({
      patientId,
      doctorId,
      title,
      description,
      scheduledAt: new Date(scheduledAt),
      duration: duration ?? 60,
      notes,
    });
    return created(operation);
  } catch (e) {
    return serverError(e);
  }
}
