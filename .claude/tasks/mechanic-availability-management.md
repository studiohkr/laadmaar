# Plan: Mechanic Availability Management

## Task Description

Mechanics need a way to manage their availability within the platform. They should be able to flag specific dates as "available" or "unavailable" through their dashboard. This allows the platform to know when mechanics can take on installation jobs, and operators can use this information when matching leads to mechanics.

## Objective

When this plan is complete, mechanics will have a dedicated "Beschikbaarheid" (Availability) page in their dashboard where they can view a calendar and toggle dates as available or unavailable. The data will be stored in a new Payload collection and accessible to operators in the admin panel.

## Problem Statement

Currently there is no mechanism for mechanics to communicate their availability. Without this, operators must manually coordinate schedules, and the platform cannot intelligently match leads to mechanics who are actually available on the required dates.

## Solution Approach

1. **New `MechanicAvailability` Payload collection** to store date entries per mechanic, each marked as `available` or `unavailable`.
2. **New dashboard page** at `/monteur/beschikbaarheid` with a monthly calendar view where mechanics can click dates to toggle their availability status.
3. **Server actions** to load and save availability entries for the logged-in mechanic.
4. **Sidebar navigation update** to include the new "Beschikbaarheid" link.
5. **Admin visibility** so operators can see mechanic availability in the Payload admin panel.

Default assumption: dates without an entry are considered "unknown/unset" (neither explicitly available nor unavailable). This gives mechanics full control over what they communicate.

## Relevant Files

Use these files to complete the task:

- `apps/admin/src/payload.config.ts` - Register the new collection
- `apps/admin/src/collections/Mechanics.ts` - Reference for existing mechanic patterns, access control, auth setup
- `apps/admin/src/collections/Users.ts` - Reference for access control patterns (isOperator)
- `apps/admin/src/access/isOperator.ts` - Reuse for operator-only access
- `apps/admin/src/lib/mechanic-auth.ts` - `getMechanic()` helper for auth in server actions
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx` - Dashboard layout (no changes needed, children render automatically)
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/sidebar-nav.tsx` - Add "Beschikbaarheid" nav item
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/styles.css` - Add calendar/availability styles
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/actions.ts` - Reference for server action patterns
- `apps/admin/src/payload-types.ts` - Will be regenerated after collection is added

### New Files

- `apps/admin/src/collections/MechanicAvailability.ts` - New Payload collection definition
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/page.tsx` - Availability page (server component)
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/availability-calendar.tsx` - Calendar client component
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/actions.ts` - Server actions for loading/saving availability
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/styles.css` - Calendar-specific styles

## Implementation Phases

### Phase 1: Foundation

- Create the `MechanicAvailability` collection with proper fields and access control
- Register it in `payload.config.ts`
- Generate updated types

### Phase 2: Core Implementation

- Build server actions for fetching and toggling availability dates
- Build the calendar UI component with month navigation and date toggling
- Build the page server component
- Add styles for the calendar

### Phase 3: Integration & Polish

- Add "Beschikbaarheid" to the sidebar navigation
- Ensure mobile responsiveness of the calendar
- Validate the full flow works end-to-end

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You're responsible for deploying the right team members with the right context to execute the plan.
- IMPORTANT: You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members to the building, validating, testing, deploying, and other tasks.
  - This is critical. Your job is to act as a high level director of the team, not a builder.
  - Your role is to validate all work is going well and make sure the team is on track to complete the plan.
  - You'll orchestrate this by using the Task\* Tools to manage coordination between the team members.
  - Communication is paramount. You'll use the Task\* Tools to communicate with the team members and ensure they're on track to complete the plan.
- Take note of the session id of each team member. This is how you'll reference them.

### Team Members

- Specialist
  - Name: backend-availability
  - Role: Create the MechanicAvailability Payload collection, register it in config, build server actions for loading/toggling availability
  - Agent Type: backend-engineer
  - Resume: true

- Specialist
  - Name: frontend-calendar
  - Role: Build the availability calendar page, calendar client component, styles, and update sidebar navigation
  - Agent Type: frontend-specialist
  - Resume: true

- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

- IMPORTANT: Execute every step in order, top to bottom. Each task maps directly to a `TaskCreate` call.
- Before you start, run `TaskCreate` to create the initial task list that all team members can see and execute.

### 1. Create MechanicAvailability Collection

- **Task ID**: create-collection
- **Depends On**: none
- **Assigned To**: backend-availability
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/collections/MechanicAvailability.ts` with these fields:
  - `mechanic` - relationship to `mechanics` collection, required, indexed
  - `date` - date field, required (store as YYYY-MM-DD)
  - `type` - select field with options: `available` (Beschikbaar) and `unavailable` (Niet beschikbaar)
- Access control:
  - `create`: authenticated mechanics can create for themselves, operators can create for any
  - `read`: mechanics see only their own entries (`{ mechanic: { equals: user.id } }`), operators see all
  - `update`: mechanics can update their own, operators can update all
  - `delete`: mechanics can delete their own, operators can delete all
- Add a unique compound constraint or hook to prevent duplicate date entries for the same mechanic (use `beforeValidate` hook to check for existing entry with same mechanic + date)
- Admin config: `group: 'Monteurs'`, `useAsTitle: 'date'`, `defaultColumns: ['mechanic', 'date', 'type']`
- Register the collection in `apps/admin/src/payload.config.ts` (import and add to collections array)
- Run `npm run generate:types` from the admin app to regenerate `payload-types.ts`

### 2. Build Server Actions for Availability

- **Task ID**: build-actions
- **Depends On**: create-collection
- **Assigned To**: backend-availability
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/actions.ts` with:
  - `getAvailability(year: number, month: number)` - fetches all availability entries for the logged-in mechanic for the given month. Use `getMechanic()` for auth. Query the `mechanic-availability` collection filtering by mechanic ID and date range. Return array of `{ date: string, type: 'available' | 'unavailable' }`.
  - `toggleAvailability(date: string, type: 'available' | 'unavailable')` - for the logged-in mechanic, if an entry exists for that date: if same type, delete it (untoggle); if different type, update it. If no entry exists, create one. Use `overrideAccess: true` after verifying the mechanic is authenticated. Return updated list for the month.
- Follow the patterns from `apps/admin/src/app/(frontend)/monteur/(dashboard)/actions.ts` for server action structure

### 3. Build Calendar UI and Page

- **Task ID**: build-calendar-ui
- **Depends On**: build-actions
- **Assigned To**: frontend-calendar
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/page.tsx`:
  - Server component, uses `getMechanic()` to check auth (redirect if not logged in)
  - Renders heading "Beschikbaarheid" and the `AvailabilityCalendar` client component
  - Import styles
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/availability-calendar.tsx`:
  - Client component with `'use client'`
  - State: current month/year, availability entries map (date string -> type), loading state
  - On mount and month change: call `getAvailability(year, month)` to load data
  - Render a monthly calendar grid (Mo-Su headers, date cells for the month)
  - Each date cell shows visual indicator: green for available, red for unavailable, neutral for unset
  - Clicking a date cycles: unset -> available -> unavailable -> unset (three-state toggle)
  - On click: call `toggleAvailability(date, nextType)` or delete action, update local state optimistically
  - Month navigation: prev/next buttons, display "Maart 2026" style month name in Dutch
  - Legend showing what the colors mean
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/styles.css`:
  - Calendar grid styles matching the existing dark theme (rgba whites, system-ui font)
  - Date cell states: `.date-available` (green tint like profile-badge-active), `.date-unavailable` (red tint like profile-badge-rejected), default (transparent)
  - Month navigation bar styles
  - Legend styles
  - Mobile responsive: calendar cells should shrink on small screens, touch-friendly tap targets (min 44px)
  - Follow existing patterns from `apps/admin/src/app/(frontend)/monteur/(dashboard)/styles.css`

### 4. Update Sidebar Navigation

- **Task ID**: update-sidebar
- **Depends On**: build-calendar-ui
- **Assigned To**: frontend-calendar
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Edit `apps/admin/src/app/(frontend)/monteur/(dashboard)/sidebar-nav.tsx`:
  - Add `{ href: '/monteur/beschikbaarheid', label: 'Beschikbaarheid' }` to the items array, between "Opdrachten" and the disabled "Instellingen" item
- Remove or keep the disabled "Instellingen" span as-is

### 5. Validate All Work

- **Task ID**: validate-all
- **Depends On**: create-collection, build-actions, build-calendar-ui, update-sidebar
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify `MechanicAvailability` collection exists with correct fields, access control, and admin config
- Verify collection is registered in `payload.config.ts`
- Verify server actions exist and handle auth, CRUD operations, and edge cases
- Verify calendar component renders month grid, handles three-state toggle, month navigation
- Verify styles follow existing dark theme patterns
- Verify sidebar nav includes "Beschikbaarheid" link
- Verify mobile responsive styles are present
- Run `npm run build` from the admin app to check for TypeScript/build errors
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] New `MechanicAvailability` collection exists with `mechanic` (relationship), `date`, and `type` fields
- [ ] Collection has proper access control: mechanics see/edit only their own, operators see/edit all
- [ ] Duplicate date entries per mechanic are prevented
- [ ] Collection is registered in Payload config and appears in admin panel under "Monteurs" group
- [ ] Dashboard page exists at `/monteur/beschikbaarheid` behind mechanic auth
- [ ] Calendar displays current month with navigable prev/next month controls
- [ ] Clicking a date toggles through available/unavailable/unset states
- [ ] Calendar cells visually distinguish available (green), unavailable (red), and unset (neutral)
- [ ] Availability data persists across page reloads
- [ ] Sidebar navigation includes "Beschikbaarheid" link that highlights when active
- [ ] Calendar is responsive on mobile (min 44px touch targets)
- [ ] Project builds without TypeScript errors

## Validation Commands

Execute these commands to validate the task is complete:

- `cd apps/admin && npm run build` - Verify the project builds without errors
- `cd apps/admin && npx payload generate:types` - Verify types generate correctly
- Manually verify files exist:
  - `apps/admin/src/collections/MechanicAvailability.ts`
  - `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/page.tsx`
  - `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/availability-calendar.tsx`
  - `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/actions.ts`
  - `apps/admin/src/app/(frontend)/monteur/(dashboard)/beschikbaarheid/styles.css`

## Notes

- Dutch language is used throughout the UI (consistent with existing pages)
- The calendar should use Monday as the first day of the week (European convention)
- Month names should be in Dutch: januari, februari, maart, april, mei, juni, juli, augustus, september, oktober, november, december
- No external calendar library needed -- a simple CSS grid calendar is sufficient and consistent with the no-dependency approach used elsewhere in the frontend
- The three-state toggle (unset -> available -> unavailable -> unset) gives mechanics clear control. An alternative two-click approach (click once for available, click again for unavailable, click again to clear) could also work.
- Future enhancement: bulk date selection (drag to select range), but out of scope for this task
