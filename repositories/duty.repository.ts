import { prisma } from "@/lib/prisma";
import type { ShiftType } from "@prisma/client";

const FULL_INCLUDE = {
  doctor: { include: { user: true } },
  nurse: { include: { user: true } },
} as const;

export const dutyRepository = {
  findByDate(date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return prisma.dailyDuty.findMany({
      where: { date: { gte: start, lte: end } },
      include: FULL_INCLUDE,
      orderBy: { department: "asc" },
    });
  },

  findByDepartment(department: string) {
    return prisma.dailyDuty.findMany({
      where: { department },
      include: FULL_INCLUDE,
      orderBy: { date: "desc" },
    });
  },

  findAllGroupedByDepartment() {
    return prisma.dailyDuty.findMany({
      include: FULL_INCLUDE,
      orderBy: [{ department: "asc" }, { date: "desc" }],
    });
  },

  create(data: {
    userId: string;
    doctorId?: string;
    nurseId?: string;
    department: string;
    date: Date;
    shift: ShiftType;
    notes?: string;
  }) {
    return prisma.dailyDuty.create({ data, include: FULL_INCLUDE });
  },

  delete(id: string) {
    return prisma.dailyDuty.delete({ where: { id } });
  },
};
