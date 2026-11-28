import { prisma } from "@/lib/prisma";
import type { WardType, PatientCategory, AdmissionStatus } from "@prisma/client";

const ADMISSION_INCLUDE = {
  patient: { include: { user: true } },
  room: { include: { ward: true } },
} as const;

export const wardRepository = {
  findAllWithRooms() {
    return prisma.ward.findMany({
      include: {
        rooms: {
          include: {
            admissions: {
              where: { status: "ADMITTED" },
              include: { patient: { include: { user: true } } },
            },
          },
          orderBy: { roomNumber: "asc" },
        },
      },
      orderBy: { type: "asc" },
    });
  },

  findByType(type: WardType) {
    return prisma.ward.findMany({
      where: { type },
      include: {
        rooms: {
          include: {
            admissions: {
              where: { status: "ADMITTED" },
              include: { patient: { include: { user: true } } },
            },
          },
          orderBy: { roomNumber: "asc" },
        },
      },
    });
  },

  createWard(name: string, type: WardType, capacity: number) {
    return prisma.ward.create({ data: { name, type, capacity } });
  },

  createRoom(wardId: string, roomNumber: string, floor: number, capacity: number) {
    return prisma.room.create({ data: { wardId, roomNumber, floor, capacity } });
  },

  admitPatient(patientId: string, roomId: string, category: PatientCategory, notes?: string) {
    return prisma.wardAdmission.create({
      data: { patientId, roomId, category, notes },
      include: ADMISSION_INCLUDE,
    });
  },

  dischargePatient(admissionId: string) {
    return prisma.wardAdmission.update({
      where: { id: admissionId },
      data: { status: "DISCHARGED", dischargedAt: new Date() },
    });
  },

  countByCategory(category: PatientCategory) {
    return prisma.wardAdmission.count({ where: { category, status: "ADMITTED" } });
  },

  findActiveAdmissions(category?: PatientCategory) {
    return prisma.wardAdmission.findMany({
      where: { status: "ADMITTED", ...(category ? { category } : {}) },
      include: ADMISSION_INCLUDE,
      orderBy: { admittedAt: "desc" },
    });
  },
};
