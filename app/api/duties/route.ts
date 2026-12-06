import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { dutyRepository } from "@/repositories/duty.repository";
import { ok, created, unauthorized, forbidden, badRequest, serverError } from "@/utils/api-response";
import type { ShiftType } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN" && session.user.role !== "DOCTOR" && session.user.role !== "NURSE" && session.user.role !== "HOSPITAL") return forbidden();

    const department = req.nextUrl.searchParams.get("department");
    const dateStr = req.nextUrl.searchParams.get("date");

    if (dateStr) {
      const data = await dutyRepository.findByDate(new Date(dateStr));
      return ok(data);
    }
    if (department) {
      const data = await dutyRepository.findByDepartment(department);
      return ok(data);
    }
    const data = await dutyRepository.findAllGroupedByDepartment();
    return ok(data);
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
    const { doctorId, nurseId, department, date, shift, notes } = body;
    if (!department || !date || !shift) return badRequest("department, date, shift required");
    if (!doctorId && !nurseId) return badRequest("doctorId or nurseId required");

    const duty = await dutyRepository.create({
      userId: doctorId ?? nurseId ?? session.user.id,
      doctorId,
      nurseId,
      department,
      date: new Date(date),
      shift: shift as ShiftType,
      notes,
    });
    return created(duty);
  } catch (e) {
    return serverError(e);
  }
}
