import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { operationRepository } from "@/repositories/operation.repository";
import { ok, unauthorized, forbidden, badRequest, serverError } from "@/utils/api-response";
import type { OperationStatus } from "@prisma/client";

const VALID_STATUSES: OperationStatus[] = ["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) return unauthorized();
    if (
      session.user.role !== "ADMIN" &&
      session.user.role !== "DOCTOR" &&
      session.user.role !== "HOSPITAL"
    ) return forbidden();

    const { id } = await params;
    const body = await req.json();
    const { status, notes } = body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return badRequest("Valid status required: SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED");
    }

    const operation = await operationRepository.updateStatus(id, status as OperationStatus, notes);
    return ok(operation);
  } catch (e) {
    return serverError(e);
  }
}
