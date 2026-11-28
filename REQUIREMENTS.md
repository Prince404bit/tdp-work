# HealthCare+ — System Requirements

## System Requirements

| Requirement | Version |
|---|---|
| Node.js | 18.x or higher |
| npm | 9.x or higher |
| PostgreSQL | 14.x or higher |
| Git | Latest |
| OS | Windows / macOS / Linux |

---

## External Services Required

### 1. PostgreSQL Database
- Local install: https://www.postgresql.org/download/
- Or use a cloud provider: [Supabase Postgres](https://supabase.com), [Neon](https://neon.tech), [Vercel Postgres](https://vercel.com/storage/postgres)

### 2. Supabase (File Storage)
- Sign up at https://supabase.com
- Create a project and a **private** storage bucket named `medical-records`
- You need:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`

### 3. Resend (Email Notifications)
- Sign up at https://resend.com
- Create an API key
- You need:
  - `RESEND_API_KEY`
  - `RESEND_FROM_EMAIL` (a verified sender email/domain)

### 4. Upstash Redis (Rate Limiting)
- Sign up at https://upstash.com
- Create a Redis database
- You need:
  - `UPSTASH_REDIS_REST_URL`
  - `UPSTASH_REDIS_REST_TOKEN`

---

## Environment Variables

Copy `.env.example` to `.env` and fill in all values:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/healthcare_db"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-with: openssl rand -base64 32"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
SUPABASE_STORAGE_BUCKET="medical-records"

# Resend
RESEND_API_KEY="re_your_api_key"
RESEND_FROM_EMAIL="noreply@yourdomain.com"

# Upstash Redis
UPSTASH_REDIS_REST_URL="https://your-redis.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-token"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="HealthCare+"
```

---

## npm Dependencies

All dependencies are managed via `package.json`. Run `npm install` to install everything.

### Key Production Dependencies
- `next` 16.x — Framework
- `react` 19.x — UI library
- `prisma` / `@prisma/client` 7.x — ORM
- `next-auth` 5.x (beta) — Authentication
- `@supabase/supabase-js` — File storage
- `resend` — Email
- `@upstash/ratelimit` + `@upstash/redis` — Rate limiting
- `zod` — Validation
- `react-hook-form` — Forms
- `@tanstack/react-query` — Data fetching
- `zustand` — State management
- `recharts` — Charts
- `bcryptjs` — Password hashing
- `tailwindcss` v4 — Styling

### Key Dev Dependencies
- `typescript` 5.x
- `tsx` — Run TypeScript scripts (used for seeding)
- `eslint` 9.x
- `@tailwindcss/postcss`
