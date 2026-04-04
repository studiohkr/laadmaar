# Plan: Mechanic Signup Flow

## Task Description

Build a complete mechanic registration flow for the Laadmaar platform. Mechanics need to sign up with their business details (KVK nummer, bedrijfsnaam, adres, werkgebied straal). The address must be geocoded to lat/lng coordinates. An operator must verify/approve the mechanic before the account becomes active. The signup page must be in Dutch. Since mechanic fields are fundamentally different from clients/operators, a separate Payload collection is used.

## Objective

When complete:

1. A new `Mechanics` Payload collection exists with auth, business fields, geocoded address, and approval status
2. A Dutch-language signup page at `/monteur/aanmelden` allows mechanics to register
3. Address input is geocoded to lat/lng using the PDOK Locatieserver (free Dutch geocoding API, no key needed)
4. New mechanic accounts default to `status: 'pending'` and cannot authenticate until an operator sets them to `active`
5. Operators can approve/reject mechanics from the Payload admin panel
6. The existing Users collection (operators/clients) continues to work unchanged

## Problem Statement

The platform needs mechanics to self-register, but their profile data (KVK, business name, service radius) is structurally different from clients and operators. A single Users collection with role-based fields would become unwieldy. Additionally, mechanic accounts require an approval workflow before activation.

## Solution Approach

- **Separate `Mechanics` collection** with `auth: true` in Payload CMS. This gives mechanics their own auth endpoints (`/api/mechanics/login`, `/api/mechanics/me`, etc.) without polluting the Users collection.
- **`status` field** with values `pending | active | rejected`. A Payload `beforeLogin` hook on the Mechanics collection blocks login when status is not `active`.
- **PDOK Locatieserver** for geocoding (`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free`). Free, no API key, purpose-built for Dutch addresses. Called server-side via a Payload `beforeChange` hook when the address changes.
- **Next.js App Router page** at `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` with a server action for form submission. The page uses plain HTML/CSS (matching existing frontend style) with Dutch labels.
- **Remove `mechanic` from Users role options** since mechanics now have their own collection. Update seed data accordingly.

## Relevant Files

- `apps/admin/src/payload.config.ts` -- Add Mechanics collection import, add to collections array, update CORS if needed
- `apps/admin/src/collections/Users.ts` -- Remove 'mechanic' role option since mechanics get their own collection
- `apps/admin/src/seed.ts` -- Update seed to create a test mechanic in the new collection instead of Users
- `apps/admin/src/payload-types.ts` -- Will be regenerated after collection changes
- `apps/admin/src/app/(frontend)/layout.tsx` -- May need updating for Dutch lang attribute on signup pages
- `apps/admin/src/app/(frontend)/styles.css` -- Existing styles to extend for the signup form

### New Files

- `apps/admin/src/collections/Mechanics.ts` -- New Payload collection definition with auth, business fields, geocoding hooks, and approval status
- `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` -- Dutch signup page with form and server action
- `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css` -- Signup page styles
- `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts` -- Server action for mechanic registration (creates doc via Payload local API, calls PDOK for geocoding)

## Implementation Phases

### Phase 1: Foundation -- Mechanics Collection

Create the Payload collection with all fields, access control, hooks, and integrate into the config.

**Mechanics collection schema:**

```typescript
// apps/admin/src/collections/Mechanics.ts
import type { CollectionConfig } from "payload";

export const Mechanics: CollectionConfig = {
  slug: "mechanics",
  auth: true,
  admin: {
    useAsTitle: "bedrijfsnaam",
    defaultColumns: ["bedrijfsnaam", "email", "kvkNummer", "status"],
    group: "Monteurs",
  },
  access: {
    // Anyone can create (signup)
    create: () => true,
    // Operators see all; mechanics see only themselves
    read: ({ req: { user } }) => {
      if (!user) return false;
      if ("role" in user && user.role === "operator") return true;
      return { id: { equals: user.id } };
    },
    // Operators can update all; mechanics can update themselves (but not status)
    update: ({ req: { user } }) => {
      if (!user) return false;
      if ("role" in user && user.role === "operator") return true;
      return { id: { equals: user.id } };
    },
    // Only operators can delete
    delete: ({ req: { user } }) => {
      if (!user) return false;
      return "role" in user && user.role === "operator";
    },
  },
  hooks: {
    beforeLogin: [
      // Block login if not approved
      ({ user }) => {
        if (user.status !== "active") {
          throw new Error(
            "Account is niet actief. Wacht op goedkeuring van een beheerder.",
          );
        }
      },
    ],
    beforeChange: [
      // Geocode address when it changes
      async ({ data, originalDoc }) => {
        if (data?.adres && data.adres !== originalDoc?.adres) {
          try {
            const response = await fetch(
              `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(data.adres)}&rows=1`,
            );
            const result = await response.json();
            if (result.response?.docs?.[0]) {
              const doc = result.response.docs[0];
              // PDOK returns centroide_ll as "POINT(lng lat)"
              const match = doc.centroide_ll?.match(/POINT\(([^ ]+) ([^ ]+)\)/);
              if (match) {
                data.longitude = parseFloat(match[1]);
                data.latitude = parseFloat(match[2]);
              }
            }
          } catch {
            // Geocoding failure is non-blocking; operator can fix later
          }
        }
        return data;
      },
    ],
  },
  fields: [
    {
      name: "kvkNummer",
      label: "KVK Nummer",
      type: "text",
      required: true,
      unique: true,
      admin: { description: "Kamer van Koophandel registratienummer" },
    },
    {
      name: "bedrijfsnaam",
      label: "Bedrijfsnaam",
      type: "text",
      required: true,
    },
    {
      name: "contactpersoon",
      label: "Contactpersoon",
      type: "text",
      required: true,
    },
    {
      name: "telefoon",
      label: "Telefoon",
      type: "text",
    },
    // -- Address & Geolocation --
    {
      name: "adres",
      label: "Adres",
      type: "text",
      required: true,
      admin: {
        description: "Volledig adres (straat, huisnummer, postcode, plaats)",
      },
    },
    {
      name: "latitude",
      type: "number",
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Automatisch bepaald via adres",
      },
    },
    {
      name: "longitude",
      type: "number",
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "Automatisch bepaald via adres",
      },
    },
    {
      name: "straal",
      label: "Werkgebied (straal in km)",
      type: "number",
      required: true,
      min: 1,
      max: 200,
      defaultValue: 25,
      admin: { description: "Maximale reisafstand in kilometers" },
    },
    // -- Approval --
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      options: [
        { label: "In afwachting", value: "pending" },
        { label: "Actief", value: "active" },
        { label: "Afgewezen", value: "rejected" },
      ],
      access: {
        // Only operators can change status
        update: ({ req: { user } }) => {
          if (!user) return false;
          return "role" in user && user.role === "operator";
        },
        // Hide from create (auto-set to pending)
        create: () => false,
      },
      admin: {
        position: "sidebar",
        description: "Alleen beheerders kunnen de status wijzigen",
      },
    },
  ],
};
```

### Phase 2: Frontend Signup Page

Build the Dutch-language signup page with a server action. The form collects all required fields and calls the Payload local API to create the mechanic document.

**Key design decisions:**

- Server action handles form submission (no client-side JS framework needed)
- The action calls `payload.create({ collection: 'mechanics', ... })` directly
- Success state shows a confirmation message in Dutch explaining the approval wait
- Error handling shows Dutch error messages
- Styling extends the existing `(frontend)/styles.css` dark theme

**Page structure:**

```
/monteur/aanmelden
  - H1: "Registreer als monteur"
  - Form fields: Email, Wachtwoord, Contactpersoon, Telefoon, KVK Nummer, Bedrijfsnaam, Adres, Straal
  - Submit button: "Registreren"
  - Success message: "Registratie ontvangen! Een beheerder zal je account beoordelen."
  - Link to login (for when the mechanic app exists)
```

### Phase 3: Integration & Polish

- Remove `mechanic` role from Users collection (mechanics have their own collection now)
- Update seed.ts to create a test mechanic in the Mechanics collection
- Update payload.config.ts to register the Mechanics collection
- Regenerate payload types
- Verify operators can still log in to admin and see/approve mechanics
- Verify clients/operators auth flow is unaffected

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
  - Role: Create the Mechanics Payload collection, hooks, access control, update payload config, update seed, remove mechanic role from Users
  - Agent Type: backend-engineer
  - Resume: true

- Specialist
  - Name: builder-frontend
  - Role: Build the Dutch-language signup page with server action, form, styling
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

### 1. Create Mechanics Collection

- **Task ID**: create-mechanics-collection
- **Depends On**: none
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/collections/Mechanics.ts` with the full collection definition as specified in Phase 1
- Include all fields: kvkNummer, bedrijfsnaam, contactpersoon, telefoon, adres, latitude, longitude, straal, status
- Implement the `beforeLogin` hook to block login when status is not `active`
- Implement the `beforeChange` hook for PDOK geocoding (parse `centroide_ll` from `POINT(lng lat)` format)
- Set access control: public create, operator full access, mechanic self-access, status field operator-only
- Register the collection in `apps/admin/src/payload.config.ts` (add import and add to collections array)
- Remove `{ label: 'Mechanic', value: 'mechanic' }` from the role options in `apps/admin/src/collections/Users.ts`
- Update `apps/admin/src/seed.ts`: remove the mechanic user creation from Users, add a seed mechanic in the Mechanics collection with status `active` (email: `monteur@laadmaar.nl`, password: `monteur123`, kvkNummer: `12345678`, bedrijfsnaam: `Test Elektra BV`, contactpersoon: `Jan de Monteur`, adres: `Damrak 1, 1012 LG Amsterdam`, straal: 30)
- Run `npm run generate:types -w admin` to regenerate payload-types.ts

### 2. Build Signup Page

- **Task ID**: build-signup-page
- **Depends On**: create-mechanics-collection
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` with a Dutch-language registration form
- Create `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts` with a server action that:
  - Validates required fields server-side
  - Calls `payload.create({ collection: 'mechanics', data: { ... } })` via the local API
  - Returns success/error state (no redirect needed, show inline message)
- Create `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css` extending the existing dark theme from `(frontend)/styles.css`
- All labels, placeholders, error messages, and UI text must be in Dutch
- Form fields: Email, Wachtwoord, Contactpersoon, Telefoon, KVK Nummer, Bedrijfsnaam, Adres (full address string), Straal (number input with km unit, default 25)
- Success state: Show message "Registratie ontvangen! Een beheerder zal je account beoordelen. Je ontvangt bericht zodra je account is geactiveerd."
- Error state: Show Dutch error messages inline (e.g., "Dit KVK nummer is al geregistreerd", "Vul alle verplichte velden in")
- Use React 19 `useActionState` for form state management (this is Next.js 16 with React 19)
- Keep it simple: no client component wrapper needed if using progressive enhancement with server actions

### 3. Validate All Work

- **Task ID**: validate-all
- **Depends On**: create-mechanics-collection, build-signup-page
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify the Mechanics collection exists at `apps/admin/src/collections/Mechanics.ts` with all required fields
- Verify `payload.config.ts` includes the Mechanics collection
- Verify `Users.ts` no longer has the `mechanic` role option
- Verify seed.ts creates a mechanic in the new collection
- Verify the signup page exists at the correct route and all text is in Dutch
- Verify the server action properly creates mechanics via Payload local API
- Verify geocoding hook calls PDOK and parses the WKT point format correctly
- Verify `beforeLogin` hook blocks non-active mechanics
- Verify access control: public create, operator full access, self-access for mechanics, operator-only status field
- Run `npm run build -w admin` to verify TypeScript compilation
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] New `mechanics` Payload collection with auth enabled and all specified fields (kvkNummer, bedrijfsnaam, contactpersoon, telefoon, adres, latitude, longitude, straal, status)
- [ ] `kvkNummer` field is unique
- [ ] `status` field defaults to `pending` with options: pending, active, rejected
- [ ] Only operators can change the `status` field
- [ ] `beforeLogin` hook prevents mechanics with status !== `active` from authenticating
- [ ] `beforeChange` hook geocodes the `adres` field via PDOK Locatieserver and stores lat/lng
- [ ] Signup page at `/monteur/aanmelden` with all form fields in Dutch
- [ ] Server action creates mechanic via Payload local API
- [ ] Success message displayed after registration (in Dutch)
- [ ] Error messages displayed in Dutch (duplicate KVK, missing fields, etc.)
- [ ] `mechanic` role removed from Users collection
- [ ] Seed data includes a test mechanic in the new collection
- [ ] Operators and clients can still log in via the Users collection
- [ ] `npm run build -w admin` compiles without errors

## Validation Commands

Execute these commands to validate the task is complete:

- `cd apps/admin && npx payload generate:types` -- Regenerate types to verify collection schema is valid
- `npm run build -w admin` -- Verify the project builds without TypeScript errors
- `grep -r "mechanic" apps/admin/src/collections/Users.ts` -- Should return no matches (mechanic role removed)
- `grep -r "mechanics" apps/admin/src/payload.config.ts` -- Should show the Mechanics import and collection registration

## Notes

- **PDOK Locatieserver** is used for geocoding because it is free, requires no API key, and is specifically built for Dutch addresses. Endpoint: `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q={query}&rows=1`. Returns WKT format `POINT(longitude latitude)` in the `centroide_ll` field.
- **Multi-collection auth in Payload 3**: When multiple collections have `auth: true`, each gets its own auth endpoints (e.g., `/api/mechanics/login`). The `admin.user` config determines which collection is used for admin panel login (stays as `users` for operators).
- **Future considerations**: Email notification to mechanic on approval, email notification to operators on new registration, KVK number validation against the KVK API.
- The signup form uses a server action with `useActionState` (React 19) for progressive enhancement. No additional client-side libraries needed.
