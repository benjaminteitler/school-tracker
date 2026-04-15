# Architecture

## Overview

School Tracker is a local-first, single-user web app for managing courses, recurring class schedules, assignments, exams, and calendar events.

Current stack:
- Next.js 16 (App Router) + React 19
- TypeScript
- Prisma ORM
- SQLite (local file via DATABASE_URL)

Current runtime mode:
- No authentication
- No multi-user model
- No Docker requirement for MVP
- Server-rendered dashboard at root route

## High-level architecture

The app follows a simple layered structure:

1. UI layer (Next.js App Router)
- File: src/app/page.tsx
- Role: Render dashboard cards, lists, and weekly schedule view.
- Uses server-side data fetching by calling the dashboard aggregation module.

2. Domain aggregation layer
- File: src/lib/dashboard.ts
- Role: Compose dashboard-specific data by querying multiple tables and shaping view models.
- Encapsulates ordering, filtering, and projection for today schedule, upcoming items, and stats.

3. Data access layer
- File: src/lib/db.ts
- Role: Provide a singleton Prisma client.
- Prevents repeated Prisma client initialization during development hot reloads.

4. Persistence layer
- File: prisma/schema.prisma
- Role: Source of truth for relational schema and enums.
- Backed by local SQLite database.

5. Development data bootstrap
- File: prisma/seed.cjs
- Role: Seed representative sample data for local development and demos.

## Current request and data flow

Root page flow (GET /):

1. Next.js renders src/app/page.tsx as a dynamic server component.
2. The page calls getDashboardData() in src/lib/dashboard.ts.
3. Dashboard module executes parallel Prisma queries for:
- courses with schedules, assignments, and exams
- today class schedules
- upcoming assignments
- upcoming exams
- upcoming calendar events
4. Dashboard module maps raw records into view-friendly models and computed summaries.
5. Page renders the returned structure into dashboard sections.

This flow is read-only today. No write route handlers or server actions are implemented yet.

## Module boundaries

src/app/page.tsx
- Presentation and display formatting.
- Small formatting helpers (priority labels, date text, grouping week rows).
- Should not contain direct Prisma calls.

src/lib/dashboard.ts
- Dashboard-specific query orchestration.
- Sorting/filtering defaults for upcoming timeline.
- Mapping DB records to typed dashboard DTOs.

src/lib/db.ts
- Prisma client lifecycle and logging policy by environment.

prisma/schema.prisma
- Entity model definitions and constraints.
- Enum definitions for status, priority, and event type.

prisma/seed.cjs
- Deterministic local sample data creation.

## Data model summary

Core entities:
- Course: parent entity for class schedules, assignments, and exams.
- ClassSchedule: recurring weekly class slots linked to Course.
- Assignment: due-based work item linked to Course.
- Exam: timed assessment linked to Course.
- CalendarEvent: non-course-specific events.
- ReminderOffset: generic reminder configuration by entity type and id.

Key enums:
- ItemStatus: TODO, IN_PROGRESS, DONE
- PriorityLevel: LOW, MEDIUM, HIGH
- EventType: SCHOOL, PERSONAL

Relationship notes:
- Course -> ClassSchedule is one-to-many.
- Course -> Assignment is one-to-many.
- Course -> Exam is one-to-many.
- Deleting Course cascades to schedules, assignments, and exams.

## Rendering strategy

The root page exports dynamic = "force-dynamic" to ensure data is fetched on demand and reflects current local DB state.

Implications:
- Dashboard freshness is prioritized over static generation.
- Suitable for local single-user workflow.

## Operational architecture

Local run sequence:
1. npm run prisma:push
2. npm run db:seed
3. npm run dev

Build sequence:
- npm run build validates TypeScript and Next production build.

Environment:
- DATABASE_URL points to a local SQLite file (typically file:./dev.db).

## Current limitations

- No CRUD endpoints or server actions yet.
- No form workflows for creating/updating/deleting entities.
- No background reminder engine yet (ReminderOffset is modeled but not wired).
- No test suite currently committed.

## Extension path (next architecture steps)

1. Add write capabilities
- Introduce Server Actions or Route Handlers for create/update/delete operations.
- Keep business shaping logic in src/lib modules, not in page components.

2. Separate query and command modules
- Keep dashboard read aggregation in dedicated read models.
- Add command modules for mutation operations per entity type.

3. Add write handlers
- Use `src/lib/validation.ts` zod schemas for input parsing at write boundaries.

4. Add tests
- Unit tests for dashboard transformations.
- Integration tests for Prisma-backed reads and writes.

5. Keep local-first defaults
- Preserve no-auth, single-user assumptions unless product scope changes.
