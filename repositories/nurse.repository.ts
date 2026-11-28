import { prisma } from "@/lib/prisma";

export const nurseRepository = {
  findByUserId(userId: string) {
    return prisma.nurse.findUnique({ where: { userId }, include: { user: true } });
  },

  findAll(page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;
    return Promise.all([
      prisma.nurse.findMany({
        skip,
        take: pageSize,
        include: { user: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.nurse.count(),
    ]);
  },

  findByDepartment(department: string) {
    return prisma.nurse.findMany({
      where: { department, isActive: true },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });
  },

  findAllGroupedByDepartment() {
    return prisma.nurse.findMany({
      where: { isActive: true },
      include: { user: true },
      orderBy: { department: "asc" },
    });
  },

  count() {
    return prisma.nurse.count();
  },

  create(userId: string, data: {
    department: string;
    licenseNumber: string;
    phone?: string;
    qualification?: string;
  }) {
    return prisma.nurse.create({ data: { userId, ...data }, include: { user: true } });
  },
};
