# Plan: Client Onboarding Lead Form

## Task Description

Create a public-facing client onboarding form at `/aanvragen` (Dutch for "request") that captures potential customers who want a home EV charging station installed. The form collects name, email, phone, and address (using the same PDOK AddressAutocomplete component from the mechanic signup). On submission, it creates a Lead in the Payload CMS Leads collection. The Leads collection must be extended with the additional fields (email, phone, address, latitude, longitude).

## Objective

When complete, visitors can fill out a form at `/aanvragen`, enter their address with autocomplete suggestions (same PDOK-based component used in mechanic signup), and submit to create a Lead record visible to operators in the admin panel.

## Problem Statement

The platform connects mechanics to clients wanting EV charging stations, but there is no client-facing intake form. The Leads collection exists but only has `name`, `city`, and `state` fields -- it lacks email, phone, and address fields needed for a proper lead capture flow.

## Solution Approach

1. Extend the Leads collection with `email`, `phone`, `address`, `latitude`, `longitude` fields and allow public `create` access
2. Extract the `AddressAutocomplete` component to a shared location so both mechanic signup and client form can use it
3. Create a new route at `/aanvragen` with a form following the same patterns as the mechanic signup (useActionState, server action, CSS)
4. The form is simpler than the mechanic signup -- no map, no account creation, just lead capture with address autocomplete

## Relevant Files

Use these files to complete the task:

- `apps/admin/src/collections/Leads.ts` -- Extend with email, phone, address, latitude, longitude fields; update create access to allow public submissions
- `apps/admin/src/app/(frontend)/monteur/aanmelden/AddressAutocomplete.tsx` -- The existing PDOK address autocomplete component to extract/share
- `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` -- Reference for form patterns (useActionState, server action integration)
- `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts` -- Reference for server action pattern (getPayload, formData parsing, error handling)
- `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css` -- Reference for form styling patterns (fieldsets, inputs, buttons)
- `apps/admin/src/app/(frontend)/layout.tsx` -- Frontend layout (shared by all frontend pages)
- `apps/admin/src/payload.config.ts` -- Payload config (Leads collection already registered)

### New Files

- `apps/admin/src/app/(frontend)/components/AddressAutocomplete.tsx` -- Shared AddressAutocomplete component (moved from mechanic signup)
- `apps/admin/src/app/(frontend)/aanvragen/page.tsx` -- Client onboarding form page
- `apps/admin/src/app/(frontend)/aanvragen/actions.ts` -- Server action to create a Lead
- `apps/admin/src/app/(frontend)/aanvragen/styles.css` -- Form styles (reuse patterns from mechanic signup styles)

## Implementation Phases

### Phase 1: Foundation

- Extend the Leads collection with new fields (`email`, `phone`, `address`, `latitude`, `longitude`)
- Update Leads `create` access to allow public submissions (currently `isOperator` only)
- Add a `beforeChange` hook to geocode the address (same pattern as Mechanics collection)
- Extract `AddressAutocomplete` to shared location and update mechanic signup import

### Phase 2: Core Implementation

- Create the `/aanvragen` route with client onboarding form page
- Create server action to validate form data and create a Lead via Payload API
- Style the form following existing patterns (centered layout, fieldsets, dark theme)
- Wire up AddressAutocomplete with hidden lat/lng fields

### Phase 3: Integration & Polish

- Verify form submission creates a Lead visible in admin panel
- Test AddressAutocomplete works in both mechanic signup and client form
- Run build to ensure no TypeScript or compilation errors
- Generate updated Payload types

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
  - Name: builder-backend
  - Role: Extend Leads collection with new fields, update access control, add geocoding hook
  - Agent Type: backend-engineer
  - Resume: true
- Specialist
  - Name: builder-frontend
  - Role: Create client onboarding form, extract shared AddressAutocomplete, build page and styles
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

### 1. Extend Leads Collection

- **Task ID**: extend-leads-collection
- **Depends On**: none
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: true (can run alongside task 2)
- Add `email` field (type: `email`, required: true)
- Add `phone` field (type: `text`, label: `Telefoon`)
- Add `address` field (type: `text`, label: `Adres`, required: true)
- Add `latitude` field (type: `number`, readOnly in admin, sidebar position)
- Add `longitude` field (type: `number`, readOnly in admin, sidebar position)
- Update `create` access from `isOperator` to `() => true` (public form submission)
- Keep `read`, `update`, `delete` as `isOperator` (only operators manage leads)
- Add `beforeChange` hook to geocode address via PDOK API (copy pattern from `Mechanics.ts` lines 42-62)
- The existing `city` field should remain -- it can be manually set by operators or derived later
- Run `npm run generate:types -w @laadmaar/admin` to regenerate Payload types after changes

### 2. Extract Shared AddressAutocomplete

- **Task ID**: extract-address-autocomplete
- **Depends On**: none
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: true (can run alongside task 1)
- Copy `apps/admin/src/app/(frontend)/monteur/aanmelden/AddressAutocomplete.tsx` to `apps/admin/src/app/(frontend)/components/AddressAutocomplete.tsx`
- Update the mechanic signup page import in `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` from `./AddressAutocomplete` to `../../components/AddressAutocomplete`
- Verify the component works with no changes needed (it's already a clean, reusable component)
- Keep the old file in place temporarily if needed for git history, but the canonical location is now the shared one

### 3. Create Client Onboarding Form

- **Task ID**: create-client-form
- **Depends On**: extract-address-autocomplete, extend-leads-collection
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/aanvragen/page.tsx`:
  - Use `'use client'` directive
  - Import `useActionState` from React, `AddressAutocomplete` from shared components
  - Form fields: naam (text, required), email (email, required), telefoon (tel, optional), adres (AddressAutocomplete, required)
  - Hidden fields for latitude/longitude (same pattern as mechanic signup)
  - Success state shows confirmation message
  - Error state shows error banner (same pattern as mechanic signup)
  - Dutch language UI labels
- Create `apps/admin/src/app/(frontend)/aanvragen/actions.ts`:
  - Server action `submitLead` using `getPayload` to create a lead in the `leads` collection
  - Parse formData for: name, email, phone, address, latitude, longitude
  - Validate required fields (name, email, address)
  - Set `city` field by extracting city from the address string (last part after comma) or leave empty
  - Set `state` to `'new'` (default)
  - Return `{ success, error }` state object
- Create `apps/admin/src/app/(frontend)/aanvragen/styles.css`:
  - Centered single-column layout (no map panel -- simpler than mechanic signup)
  - Reuse the same design tokens: dark background, white text, fieldset borders, input styles, button styles
  - Use class prefix `lead-` to avoid conflicts with mechanic signup `signup-` classes
  - Responsive: full-width on mobile, max-width ~520px centered on desktop

### 4. Validate All Work

- **Task ID**: validate-all
- **Depends On**: extend-leads-collection, extract-address-autocomplete, create-client-form
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Run `npm run build -w @laadmaar/admin` to verify the project builds without errors
- Verify the Leads collection has all required fields (email, phone, address, latitude, longitude)
- Verify the Leads collection `create` access is public
- Verify the AddressAutocomplete import in mechanic signup still works (no broken imports)
- Verify the client form at `/aanvragen` exists with correct fields
- Verify the server action creates leads with proper validation
- Verify form styling follows existing patterns
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- A form exists at `/aanvragen` that collects name, email, phone, and address
- The address field uses the same PDOK AddressAutocomplete component as the mechanic signup
- Submitting the form creates a Lead in the Payload CMS Leads collection
- The Lead record includes name, email, phone, address, latitude, longitude, city, and state (defaulting to "new")
- The Leads collection is extended with email, phone, address, latitude, and longitude fields
- The mechanic signup form continues to work with the shared AddressAutocomplete component
- The form shows a success message after submission
- The form shows validation errors for missing required fields
- The project builds without errors (`npm run build`)
- All UI text is in Dutch

## Validation Commands

Execute these commands to validate the task is complete:

- `npm run build -w @laadmaar/admin` -- Verify the project builds without errors
- `npm run generate:types -w @laadmaar/admin` -- Regenerate and verify Payload types are up to date

## Notes

- The PDOK Locatieserver API is used for Dutch address autocomplete -- same API already integrated in the mechanic signup
- The form intentionally does NOT create a user account (unlike mechanic signup) -- it only creates a Lead record
- The `city` field on Leads can be populated from the address or left for operators to fill in
- Consider adding the `/aanvragen` link to the homepage in a future iteration
