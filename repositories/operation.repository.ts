import { prisma } from "@/lib/prisma";
import type { OperationStatus } from "@prisma/client";

const FULL_INCLUDE = {
  patient: { include: { user: true } },
  doctor: { include: { user: true } },
  wardAdmission: { include: { room: { include: { ward: true } } } },
} as const;

export const operationRepository = {
  findById(id: string) {
    return prisma.operation.findUnique({ where: { id }, include: FULL_INCLUDE });
  },

  findByDoctor(doctorId: string, page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    return Promise.all([
      prisma.operation.findMany({
        where: { doctorId },
        skip,
        take: pageSize,
        include: FULL_INCLUDE,
        orderBy: { scheduledAt: "desc" },
      }),
      prisma.operation.count({ where: { doctorId } }),
    ]);
  },

  findByPatient(patientId: string) {
    return prisma.operation.findMany({
      where: { patientId },
      include: FULL_INCLUDE,
      orderBy: { scheduledAt: "desc" },
    });
  },

  findTodayByDoctor(doctorId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return prisma.operation.findMany({
      where: { doctorId, scheduledAt: { gte: start, lte: end } },
      include: FULL_INCLUDE,
      orderBy: { scheduledAt: "asc" },
    });
  },

  countTodayByDoctor(doctorId: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return prisma.operation.count({
      where: { doctorId, scheduledAt: { gte: start, lte: end } },
    });
  },

  findAll(page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    return Promise.all([
      prisma.operation.findMany({
        skip,
        take: pageSize,
        include: FULL_INCLUDE,
        orderBy: { scheduledAt: "desc" },
      }),
      prisma.operation.count(),
    ]);
  },

  create(data: {
    patientId: string;
    doctorId: string;
    wardAdmissionId?: string;
    scheduledAt: Date;
    operationType: string;
    notes?: string;
  }) {
    return prisma.operation.create({ data, include: FULL_INCLUDE });
  },

  updateStatus(id: string, status: OperationStatus, notes?: string) {
    return prisma.operation.update({
      where: { id },
      data: { status, ...(notes !== undefined ? { notes } : {}) },
    });
  },
};
