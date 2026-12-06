import type {
  User,
  Patient,
  Doctor,
  Admin,
  Nurse,
  Appointment,
  MedicalRecord,
  MedicineReminder,
  DoseLog,
  Notification,
  Ward,
  Room,
  WardAdmission,
  Operation,
  DailyDuty,
  HospitalPatientRecord,
} from "@prisma/client";

export type {
  User,
  Patient,
  Doctor,
  Admin,
  Nurse,
  Appointment,
  MedicalRecord,
  MedicineReminder,
  DoseLog,
  Notification,
  Ward,
  Room,
  WardAdmission,
  Operation,
  DailyDuty,
  HospitalPatientRecord,
};

export type {
  Role,
  Gender,
  AppointmentStatus,
  RecordType,
  ReminderFrequency,
  ReminderStatus,
  DoseStatus,
  NotificationChannel,
  WardType,
  AdmissionStatus,
  PatientCategory,
  OperationStatus,
  ShiftType,
} from "@prisma/client";

// ─── Extended / Joined Types ─────────────────────────────────────────────────

export type UserWithRole = User & {
  patient?: Patient | null;
  doctor?: Doctor | null;
  admin?: Admin | null;
  nurse?: Nurse | null;
};

export type PatientWithUser = Patient & {
  user: User;
};

export type DoctorWithUser = Doctor & {
  user: User;
};

export type NurseWithUser = Nurse & {
  user: User;
};

export type AppointmentWithRelations = Appointment & {
  patient: PatientWithUser;
  doctor: DoctorWithUser;
};

export type MedicalRecordWithRelations = MedicalRecord & {
  patient: PatientWithUser;
  doctor?: DoctorWithUser | null;
};

export type ReminderWithLogs = MedicineReminder & {
  doseLogs: DoseLog[];
};

export type WardWithRooms = Ward & {
  rooms: (Room & {
    admissions: (WardAdmission & {
      patient: PatientWithUser;
    })[];
  })[];
};

export type OperationWithRelations = Operation & {
  patient: PatientWithUser;
  doctor: DoctorWithUser;
};

export type DailyDutyWithRelations = DailyDuty & {
  doctor?: DoctorWithUser | null;
  nurse?: NurseWithUser | null;
};

// ─── API Response Types ──────────────────────────────────────────────────────

export type ApiResponse<T> = {
  data: T;
  message?: string;
};

export type ApiError = {
  error: string;
  details?: unknown;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

export type PatientDashboardStats = {
  upcomingAppointments: number;
  activeReminders: number;
  totalRecords: number;
  adherenceRate: number;
};

export type DoctorDashboardStats = {
  todayAppointments: number;
  pendingAppointments: number;
  totalPatients: number;
  completedThisMonth: number;
  todayICUPatients: number;
  todayEmergencyPatients: number;
  todayNormalVisitPatients: number;
  todayOperations: number;
};

export type AdminDashboardStats = {
  totalPatients: number;
  totalDoctors: number;
  totalNurses: number;
  totalAppointments: number;
  appointmentsToday: number;
};

export type HospitalDashboardStats = {
  totalPatients: number;
  totalDoctors: number;
  totalNurses: number;
  icuAdmitted: number;
  normalAdmitted: number;
  emergencyAdmitted: number;
  normalVisitingToday: number;
};
