# school-tracker

Local-first school tracking calendar for a single student on one laptop.

## MVP direction

- TypeScript fullstack
- Next.js app router
- SQLite for local persistence
- Prisma for the data layer
- No sign-in, no multi-user support, no Docker for MVP

## Status

The dashboard now supports local CRUD for courses, assignments, exams, and calendar events through server actions backed by Prisma. Write-boundary Zod validation is applied in mutation handlers using schemas in `src/lib/validation.ts`.

## Local Setup

1. Copy `.env.example` to `.env` if you need to create it manually.
2. Run `npm run prisma:push` to create the SQLite schema.
3. Run `npm run db:seed` to load sample courses, assignments, exams, and events.
4. Run `npm run dev` to start the app.

## Validation usage (write boundaries)

Import and parse incoming write payloads at server boundaries (server actions/route handlers):

```ts
import { assignmentCreateSchema } from "@/lib/validation";

const input = assignmentCreateSchema.parse(payload);
```

Use `.safeParse(...)` when you want structured error handling instead of throwing.

## Manual verification

This repo currently has no committed test runner. Validate changes with:

1. `npm run build` (typecheck + production compile)
2. Optional: exercise schema parsing in a local route/server action using `.parse`/`.safeParse`
