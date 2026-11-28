# HealthCare+ — Smart Healthcare Management System

A production-ready web-based healthcare management platform built with **Next.js 15**, **TypeScript**, **Prisma**, and **PostgreSQL**.

---

## Features

- **Patient Panel** — Dashboard with unique patient ID, appointments, medical records (ICU, Operation, Blood Donation, Lab, etc.), medicine reminders, dose analytics
- **Doctor Panel** — Dashboard, ICU/Emergency/Normal/Operation stats, appointments, patient management, medical records, operations schedule
- **Admin Panel** — User management, doctor verification, nurse management, ward management, system analytics, dept-wise duties
- **Nurse Panel** — Dashboard, ward overview, daily duty schedule
- **Hospital Panel** — Full hospital overview: total patients (ward-wise, room-wise), total doctors (dept-wise duties), total nurses (dept-wise duties), normal visiting patients (dept-wise)
- **Ward Management** — ICU, Normal, Emergency wards with room-wise patient tracking
- **Operation Management** — Schedule and track surgical operations per doctor
- **Daily Duty Scheduling** — Shift-based duty assignment for doctors and nurses
- **Medicine Reminder System** — Schedule medications with custom frequencies
- **Dose Tracking Analytics** — Adherence rates, daily tracking, visual charts
- **Medical Records Management** — Upload, view, and manage medical documents (9 record types)
- **Doctor Appointment Booking** — Schedule, confirm, cancel appointments

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | TailwindCSS v4 + shadcn/ui |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth v5 |
| File Storage | Supabase Storage |
| Email | Resend |
| Rate Limiting | Upstash Redis |
| State | Zustand + React Query |
| Charts | Recharts |
| Forms | React Hook Form + Zod |

---

## Project Structure

```
healthcare-plus/
├── app/
│   ├── (auth)/               # Login, Register, Forgot/Reset Password
│   ├── (dashboard)/          # Protected routes
│   │   ├── patient/          # Patient panel
│   │   ├── doctor/           # Doctor panel (+ operations)
│   │   ├── admin/            # Admin panel (+ nurses, wards)
│   │   ├── nurse/            # Nurse panel
│   │   └── hospital/         # Hospital panel (overview, wards, doctors, nurses, duties)
│   └── api/                  # API routes
├── components/               # UI & shared components
├── modules/                  # Feature-specific components
├── repositories/             # Data access layer (Prisma queries)
├── services/                 # Business logic
├── lib/                      # Auth, Prisma client, utilities
├── hooks/                    # Custom React hooks
├── types/                    # TypeScript types
├── utils/                    # Helper functions
└── prisma/
    ├── schema.prisma          # Database schema
    └── seed.ts                # Database seeder
```

---

## Setup on a New System

### Prerequisites

Make sure you have these installed:

- [Node.js 18+](https://nodejs.org/) — check with `node -v`
- [npm 9+](https://www.npmjs.com/) — check with `npm -v`
- [PostgreSQL 14+](https://www.postgresql.org/download/) — local or cloud
- [Git](https://git-scm.com/)

You also need accounts on:
- [Supabase](https://supabase.com) — for file storage
- [Resend](https://resend.com) — for emails
- [Upstash](https://upstash.com) — for rate limiting (Redis)

See [REQUIREMENTS.md](./REQUIREMENTS.md) for full details.

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/Prince404bit/healthcare-plus.git
cd healthcare-plus
```

### Step 2 — Install Dependencies

```bash
npm install
```

### Step 3 — Configure Environment Variables

Copy the example env file:

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Now open `.env` and fill in all values:

```env
# ── Database ──────────────────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:password@localhost:5432/healthcare_db"

# ── NextAuth ──────────────────────────────────────────────────────────────────
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"

# ── Supabase Storage ──────────────────────────────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
SUPABASE_STORAGE_BUCKET="medical-records"

# ── Resend Email ──────────────────────────────────────────────────────────────
RESEND_API_KEY="re_your_api_key"
RESEND_FROM_EMAIL="noreply@yourdomain.com"

# ── Upstash Redis (Rate Limiting) ─────────────────────────────────────────────
UPSTASH_REDIS_REST_URL="https://your-redis.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-token"

# ── App ───────────────────────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="HealthCare+"
```

### Step 4 — Setup PostgreSQL Database

```sql
CREATE DATABASE healthcare_db;
```

### Step 5 — Setup Supabase Storage

1. Go to your Supabase project → **Storage**
2. Create a new bucket named `medical-records`
3. Set it to **Private**
4. Add an RLS policy to allow authenticated users to upload/read

### Step 6 — Setup Database Schema

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

**Default Admin Login:**
- Email: `admin@healthcare.app`
- Password: `Admin@123456`

**Default Hospital Login:**
- Email: `hospital@healthcare.app`
- Password: `Hospital@123456`

### Step 7 — Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

```bash
npm run dev           # Start development server
npm run build         # Build for production
npm run start         # Start production server
npm run lint          # Run ESLint

npm run db:generate   # Generate Prisma client
npm run db:push       # Push schema to database
npm run db:migrate    # Run migrations
npm run db:seed       # Seed database with admin user
npm run db:studio     # Open Prisma Studio
```

---

## API Routes

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| GET | `/api/patients` | List patients (admin) |
| PUT | `/api/patients` | Update patient profile |
| GET | `/api/doctors` | List doctors |
| PUT | `/api/doctors` | Update doctor profile |
| PATCH | `/api/doctors/[id]` | Verify doctor (admin) |
| GET | `/api/appointments` | List appointments |
| POST | `/api/appointments` | Create appointment |
| PATCH | `/api/appointments/[id]` | Update appointment status |
| GET | `/api/medical-records` | List records |
| POST | `/api/medical-records` | Upload record |
| DELETE | `/api/medical-records/[id]` | Delete record |
| GET | `/api/reminders` | List reminders |
| POST | `/api/reminders` | Create reminder |
| POST | `/api/reminders/[id]/dose` | Log dose |
| GET | `/api/analytics/patient` | Patient analytics |
| GET | `/api/analytics/doctor` | Doctor analytics |
| GET | `/api/analytics/admin` | Admin analytics |
| GET/POST | `/api/wards` | List wards / admit patient / create ward |
| GET/POST | `/api/nurses` | List nurses / create nurse |
| GET/POST | `/api/operations` | List operations / create operation |
| GET/POST | `/api/duties` | List daily duties / assign duty |

---

## RBAC Permissions

| Role | Permissions |
|---|---|
| **Patient** | Manage own appointments, medical records, reminders, dose logs |
| **Doctor** | View/manage appointments, create records, view ward patients, manage operations |
| **Admin** | Manage all users, verify doctors, manage nurses, manage wards, view system analytics |
| **Nurse** | View ward patients, view appointments, view assigned duties |
| **Hospital** | Read-only view of all patients, wards, doctors, nurses, duties |

---

## Database Schema — New Models (v2)

| Model | Description |
|---|---|
| `Nurse` | Nurse profiles linked to User |
| `Ward` | Hospital wards (ICU / Normal / Emergency) |
| `Room` | Rooms within wards |
| `WardAdmission` | Patient admission records per room |
| `Operation` | Surgical operations linked to patient + doctor |
| `DailyDuty` | Shift-based duty assignments for doctors and nurses |

### New Enums

| Enum | Values |
|---|---|
| `WardType` | ICU, NORMAL, EMERGENCY |
| `PatientCategory` | ICU, EMERGENCY, NORMAL_VISIT, NORMAL_WARD |
| `AdmissionStatus` | ADMITTED, DISCHARGED, TRANSFERRED |
| `OperationStatus` | SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED |
| `ShiftType` | MORNING, AFTERNOON, NIGHT |

### Extended Enums

`RecordType` now includes: `ICU_RECORD`, `OPERATION_RECORD`, `BLOOD_DONATION`

`Role` now includes: `NURSE`, `HOSPITAL`

---

## Deployment (Vercel)

1. Push code to GitHub
2. Import project at [vercel.com](https://vercel.com)
3. Add all environment variables from `.env`
4. Deploy

After deploy:
```bash
npm run db:push
npm run db:seed
```

---

## Common Issues

**`Decimal objects are not supported` error**
Prisma `Decimal` fields (like `consultationFee`) must be converted to `Number` before passing to Client Components.

**`NEXTAUTH_SECRET` missing**
```bash
openssl rand -base64 32
```
On Windows (PowerShell):
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { [byte](Get-Random -Max 256) }))
```

**Database connection failed**
Make sure PostgreSQL is running and `DATABASE_URL` in `.env` is correct.

**New models not found after schema update**
Run `npm run db:generate` then `npm run db:push` to sync schema and regenerate Prisma client.

---

## License

Proprietary — All rights reserved.

---

Built with Next.js, TypeScript, Prisma, and PostgreSQL.
