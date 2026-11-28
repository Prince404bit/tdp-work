import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { nurseRepository } from "@/repositories/nurse.repository";
import { ok, created, unauthorized, forbidden, badRequest, serverError, paginate } from "@/utils/api-response";
import { paginationSchema } from "@/lib/validations";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN" && session.user.role !== "DOCTOR") return forbidden();

    const department = req.nextUrl.searchParams.get("department");
    if (department) {
      const data = await nurseRepository.findByDepartment(department);
      return ok(data);
    }

    const parsed = paginationSchema.safeParse({
      page: req.nextUrl.searchParams.get("page"),
      pageSize: req.nextUrl.searchParams.get("pageSize"),
    });
    if (!parsed.success) {
      const [data, total] = await nurseRepository.findAll(1, 50);
      return paginate(data, total, 1, 50);
    }
    const { page, pageSize } = parsed.data;
    const [data, total] = await nurseRepository.findAll(page, pageSize);
    return paginate(data, total, page, pageSize);
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN") return forbidden();

    const body = await req.json();
    const { userId, department, licenseNumber, phone, qualification } = body;
    if (!userId || !department || !licenseNumber) return badRequest("userId, department, licenseNumber required");

    const nurse = await nurseRepository.create(userId, { department, licenseNumber, phone, qualification });
    return created(nurse);
  } catch (e) {
    return serverError(e);
  }
}
