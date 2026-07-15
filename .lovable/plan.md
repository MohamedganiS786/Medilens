# MediLens — AI-Powered Healthcare Platform

## Important: Platform adaptation

Lovable apps run on **TanStack Start (React 19 + Vite + TypeScript)** with a built-in server layer — a standalone Express/Node server and React Router DOM are not supported here. Everything you specified still gets built, with equivalents that are production-grade:

| Your spec | What I'll build |
|---|---|
| Express REST APIs | TanStack **server functions + API routes** (same request/response contracts, all backend logic server-side) |
| JWT + bcrypt + refresh tokens | **Lovable Cloud Auth** (managed email/password auth with secure sessions, email verification, forgot/reset password — hardened beyond hand-rolled JWT) |
| Supabase PostgreSQL + Prisma | **Lovable Cloud database** (PostgreSQL with row-level security instead of Prisma) |
| Multer + local uploads | **Lovable Cloud Storage** (`reports/` bucket, 10MB limit, PDF/PNG/JPG) |
| Google Gemini API | **Lovable AI Gateway** (Gemini models, no API key setup needed) |
| React Router DOM | TanStack Router (file-based, type-safe) |

The frontend never touches the database for business logic — all reads/writes for reports, reviews, AI, and admin go through the server layer, exactly as you required.

## Roles & Auth
- Patient / Doctor / Admin with a separate `user_roles` table (secure role checks server-side)
- Register (choose Patient or Doctor; Admin seeded), login, logout, forgot/reset password, profile, settings
- Role-based protected routes and role-based sidebar navigation

## Database (relational)
`profiles`, `user_roles`, `doctors`, `patients`, `reports`, `ai_analyses`, `doctor_reviews`, `chat_messages`, `notifications` — with proper foreign keys, RLS policies, and grants.

## Patient experience
- Dashboard: Total Reports, Pending Reviews, AI Completed, Doctor Reviewed cards + charts
- Upload Report (PDF/PNG/JPG, 10MB) → stored in Cloud Storage → OCR (Gemini vision — more reliable than Tesseract for medical scans) → AI analysis (detected conditions, abnormal values, parameters, severity, risk level, patient-friendly explanation, diet & lifestyle suggestions, next steps, disclaimer) → auto-assign least-loaded doctor → notification
- My Reports list (search, filter, pagination), report detail with original file, OCR text, and full AI analysis
- AI Chat grounded ONLY in the patient's reports, OCR, AI analysis, and doctor reviews — with history, typing/streaming animation, suggested questions, copy response, clear chat, voice input (browser speech recognition)

## Doctor experience
- Dashboard: Pending Reports, Today's Reviews, Completed Reviews, Total Patients + charts
- Review queue → report detail with AI analysis → submit review (diagnosis, medicines, recommendations, diet plan, follow-up date, approve/reject) → patient notified
- Patients list

## Admin experience
- Dashboard: Total Patients, Total Doctors, Reports Uploaded/Reviewed, Pending + analytics charts (Recharts)
- Manage users (list, search, delete), manage reports, manually reassign doctors, notifications

## UI / Design
- Healthcare SaaS design system: teal primary `#0F766E`, secondary `#14B8A6`, blue accent `#2563EB`, light `#F8FAFC` background, dark mode, glassmorphism cards, rounded corners
- Framer Motion animations, Recharts dashboards, loading skeletons, toasts, error boundaries, responsive layout
- Landing page + auth pages + three role dashboards with full sidebars

## Build order
1. Enable Lovable Cloud, design system, landing + auth (register/login/reset)
2. Database schema, roles, storage bucket
3. Patient: dashboard, upload → OCR → AI analysis pipeline, reports, AI chat
4. Doctor: dashboard, review workflow
5. Admin: dashboard, user/report management, assignment
6. Notifications, settings, polish, dark mode

This is a large build — I'll deliver it in working stages so you can test as it comes together.