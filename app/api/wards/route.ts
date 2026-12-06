import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { wardRepository } from "@/repositories/ward.repository";
import { ok, created, unauthorized, forbidden, badRequest, serverError } from "@/utils/api-response";
import type { WardType, PatientCategory } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN" && session.user.role !== "DOCTOR" && session.user.role !== "NURSE" && session.user.role !== "HOSPITAL") return forbidden();

    const type = req.nextUrl.searchParams.get("type") as WardType | null;
    const data = type ? await wardRepository.findByType(type) : await wardRepository.findAllWithRooms();
    return ok(data);
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (session.user.role !== "ADMIN" && session.user.role !== "HOSPITAL") return forbidden();

    const body = await req.json();
    const { action } = body;

    if (action === "admit") {
      const { patientId, roomId, category, notes } = body;
      if (!patientId || !roomId || !category) return badRequest("patientId, roomId, category required");
      const admission = await wardRepository.admitPatient(patientId, roomId, category as PatientCategory, notes);
      return created(admission);
    }

    if (action === "create_ward") {
      const { name, type, capacity } = body;
      if (!name || !type) return badRequest("name and type required");
      const ward = await wardRepository.createWard(name, type as WardType, capacity ?? 10);
      return created(ward);
    }

    if (action === "create_room") {
      const { wardId, roomNumber, floor, capacity } = body;
      if (!wardId || !roomNumber) return badRequest("wardId and roomNumber required");
      const room = await wardRepository.createRoom(wardId, roomNumber, floor ?? 1, capacity ?? 1);
      return created(room);
    }

    if (action === "discharge") {
      const { admissionId } = body;
      if (!admissionId) return badRequest("admissionId required");
      const result = await wardRepository.dischargePatient(admissionId);
      return ok(result);
    }

    return badRequest("Invalid action");
  } catch (e) {
    return serverError(e);
  }
}
