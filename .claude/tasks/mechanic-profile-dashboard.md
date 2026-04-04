# Plan: Mechanic Profile Dashboard

## Task Description

Build a mechanic-facing dashboard with a sidebar navigation layout and a profile page as the default view. When a mechanic is logged in, they should see their profile information in a clean layout with a left sidebar menu and a right content area. This requires a mechanic login page, an auth-guarded dashboard layout, and a profile view that displays and allows editing of the mechanic's information.

## Objective

When complete:

1. A mechanic login page exists at `/monteur/inloggen` where mechanics can authenticate
2. A dashboard layout at `/monteur/(dashboard)/` provides a left sidebar + right content area
3. The default view shows the mechanic's profile with their business details
4. Unauthenticated mechanics are redirected to the login page
5. The mechanic can edit their profile information inline
6. All UI text is in Dutch, matching the existing dark theme

## Problem Statement

Mechanics can sign up via `/monteur/aanmelden` but have no way to log in or view/edit their profile after registration. The platform needs a mechanic-facing area with a persistent sidebar layout that can later be extended with additional menu items (e.g., opdrachten, planning, instellingen).

## Solution Approach

- **Login page** at `/monteur/inloggen` using Payload's mechanics auth REST API (`POST /api/mechanics/login`). Uses a server action that calls the Payload local API, sets the auth cookie, and redirects to the dashboard.
- **Dashboard route group** `(dashboard)` under `/monteur/` with a `layout.tsx` that checks mechanic authentication via `payload.auth({ headers })` against the mechanics collection. Redirects to login if unauthenticated.
- **Sidebar layout** in the dashboard layout with navigation links. Initially just "Profiel" as the active item, but structured for easy extension.
- **Profile page** as the default view (`/monteur/(dashboard)/page.tsx`) showing the mechanic's data with an edit form. Uses a server action to update the mechanic's document via `payload.update()`.
- **Styling** extends the existing dark theme with sidebar-specific CSS. No UI framework needed -- plain CSS matching the signup page's design language.

## Relevant Files

Use these files to complete the task:

- `apps/admin/src/payload.config.ts` -- Payload config with mechanics collection, needed for auth and API calls
- `apps/admin/src/collections/Mechanics.ts` -- Mechanics collection definition with all fields (kvkNummer, bedrijfsnaam, contactpersoon, telefoon, adres, straal, status, latitude, longitude). Needed to know what profile fields to display/edit.
- `apps/admin/src/app/(frontend)/layout.tsx` -- Root frontend layout (html/body). The dashboard layout nests inside this.
- `apps/admin/src/app/(frontend)/styles.css` -- Base dark theme styles. Dashboard styles should be consistent with these.
- `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` -- Existing signup page. Reference for patterns (useActionState, Dutch text, form structure).
- `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts` -- Existing server action. Reference for Payload local API usage pattern.
- `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css` -- Existing form styles. Reuse form input/button styles for consistency.

### New Files

- `apps/admin/src/app/(frontend)/monteur/inloggen/page.tsx` -- Mechanic login page with email/password form
- `apps/admin/src/app/(frontend)/monteur/inloggen/actions.ts` -- Server action for login (calls Payload mechanics auth, sets cookie, redirects)
- `apps/admin/src/app/(frontend)/monteur/inloggen/styles.css` -- Login page styles (reuses signup form styling patterns)
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx` -- Dashboard layout with sidebar nav and auth guard
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/page.tsx` -- Profile page (default dashboard view) showing mechanic data with edit capability
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/actions.ts` -- Server actions for profile update and logout
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/styles.css` -- Dashboard layout and profile page styles

## Implementation Phases

### Phase 1: Foundation -- Login Page

Create the mechanic login page. This is a prerequisite for the dashboard since we need authenticated mechanics.

**Login flow:**

1. Mechanic visits `/monteur/inloggen`
2. Enters email + password
3. Server action calls `payload.login({ collection: 'mechanics', data: { email, password } })`
4. On success, Payload sets the `payload-token` cookie automatically when using the local API. However, since mechanics are a separate auth collection, we need to use the REST API approach or manually set the cookie from the login response.
5. Redirect to `/monteur` (dashboard)

**Important Payload 3 multi-collection auth note:** When using `payload.login()` with the local API, it returns a `token` and `user`. The cookie is named `payload-token` by default for the primary user collection. For the mechanics collection, the cookie will be named `payload-token` as well but scoped to the mechanics collection. We should use the REST API from the server action to properly set the auth cookie, OR use `payload.login()` and manually set the cookie in the response.

**Recommended approach:** Use `payload.login({ collection: 'mechanics', ... })` in a server action, then use `cookies()` from `next/headers` to set the token as a cookie. On the dashboard layout, use the REST API endpoint `/api/mechanics/me` with the cookie to verify auth, or pass the token header to `payload.find()`.

Actually, the cleanest Payload 3 pattern: use the REST API from the client side or use local API + manual cookie. Let me specify the exact approach:

```typescript
// Login server action
"use server";
import { getPayload } from "payload";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import config from "@/payload.config";

export async function loginMechanic(prevState, formData) {
  const payload = await getPayload({ config: await config });
  const result = await payload.login({
    collection: "mechanics",
    data: {
      email: formData.get("email"),
      password: formData.get("password"),
    },
  });

  if (result.token) {
    const cookieStore = await cookies();
    cookieStore.set("mechanic-token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
    });
    redirect("/monteur");
  }
}
```

```typescript
// Dashboard layout auth check
import { headers as getHeaders } from "next/headers";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPayload } from "payload";
import config from "@/payload.config";

export default async function DashboardLayout({ children }) {
  const payload = await getPayload({ config: await config });
  const cookieStore = await cookies();
  const token = cookieStore.get("mechanic-token")?.value;

  if (!token) redirect("/monteur/inloggen");

  // Verify token and get mechanic data
  const headersList = new Headers();
  headersList.set("Authorization", `JWT ${token}`);

  const { user } = await payload.auth({ headers: headersList });
  // Note: payload.auth() checks the default Users collection.
  // For mechanics, we need to use the mechanics collection directly.

  // Better approach: use find with the mechanic's ID from the JWT
  // Or use the REST endpoint approach
}
```

**Revised approach for auth verification:** Since `payload.auth()` checks the admin user collection by default, for mechanics we should decode the JWT to get the mechanic ID, then verify by fetching the mechanic. Or even simpler: use Payload's `verifyJWT` utility or make a REST call to `/api/mechanics/me`.

Let me specify the simplest correct approach:

```typescript
// Auth helper for mechanics
import { getPayload } from "payload";
import { cookies } from "next/headers";
import config from "@/payload.config";
import jwt from "jsonwebtoken"; // Payload already includes this

async function getMechanic() {
  const cookieStore = await cookies();
  const token = cookieStore.get("mechanic-token")?.value;
  if (!token) return null;

  try {
    const payload = await getPayload({ config: await config });
    // Verify the token using Payload's secret
    const decoded = jwt.verify(token, process.env.PAYLOAD_SECRET) as {
      id: string;
      collection: string;
    };
    if (decoded.collection !== "mechanics") return null;

    const mechanic = await payload.findByID({
      collection: "mechanics",
      id: decoded.id,
    });
    return mechanic;
  } catch {
    return null;
  }
}
```

This is robust but requires understanding Payload's JWT structure. A simpler alternative that avoids manual JWT handling:

```typescript
// Use Payload's built-in auth by passing the token as a header
async function getMechanic() {
  const cookieStore = await cookies();
  const token = cookieStore.get("mechanic-token")?.value;
  if (!token) return null;

  try {
    // Call the REST endpoint which handles JWT verification
    const baseUrl =
      process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3001";
    const res = await fetch(`${baseUrl}/api/mechanics/me`, {
      headers: { Authorization: `JWT ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch {
    return null;
  }
}
```

**Final recommended approach:** Use the local API with `overrideAccess` since we're on the server and just need to verify the token is valid. Payload 3 JWTs contain `{ id, collection, email, iat, exp }`. We can use `jsonwebtoken` (already a Payload dependency) to decode and verify, then fetch the mechanic doc.

### Phase 2: Core Implementation -- Dashboard Layout & Profile

Build the sidebar layout and profile page.

**Sidebar layout structure:**

```
+------------------+--------------------------------+
|                  |                                |
|  LAADMAAR        |    Profiel                     |
|                  |                                |
|  [avatar/icon]   |    Bedrijfsnaam: Test BV       |
|  Bedrijfsnaam    |    KVK: 12345678               |
|                  |    Contactpersoon: Jan          |
|  > Profiel       |    Email: jan@test.nl          |
|    Opdrachten    |    Telefoon: 06-123            |
|    Instellingen  |    Adres: Damrak 1, Amsterdam  |
|                  |    Werkgebied: 25 km            |
|                  |                                |
|  [Uitloggen]     |    [Bewerken]                  |
|                  |                                |
+------------------+--------------------------------+
```

**Profile page features:**

- Display all mechanic fields in a readable format
- "Bewerken" button toggles edit mode
- Edit mode shows a form pre-filled with current values (reuses signup form styling)
- Server action updates the mechanic doc via `payload.update()`
- Status field is shown but not editable (read-only, with Dutch status label)
- Show geocoded address status (lat/lng present or "Niet bepaald")

**Sidebar nav items:**

- Profiel (active, links to `/monteur`)
- Future items can be added as greyed-out/disabled: Opdrachten, Instellingen

### Phase 3: Integration & Polish

- Add a login link on the signup success page ("Al een account? Inloggen")
- Add a signup link on the login page ("Nog geen account? Registreren")
- Ensure logout clears the mechanic-token cookie and redirects to `/monteur/inloggen`
- Responsive design: sidebar collapses on mobile (hamburger or stacked layout)
- Test auth flow end-to-end: login -> view profile -> edit profile -> logout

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
  - Name: builder-auth
  - Role: Build the mechanic login page, server actions for login/logout, and the auth helper utility for verifying mechanic sessions
  - Agent Type: backend-engineer
  - Resume: true

- Specialist
  - Name: builder-dashboard
  - Role: Build the dashboard sidebar layout, profile page with view/edit modes, profile update server action, and all dashboard styling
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

### 1. Build Mechanic Login Page

- **Task ID**: build-login-page
- **Depends On**: none
- **Assigned To**: builder-auth
- **Agent Type**: backend-engineer
- **Parallel**: true (can start immediately)
- Create `apps/admin/src/app/(frontend)/monteur/inloggen/page.tsx` with a Dutch login form (email + password)
- Create `apps/admin/src/app/(frontend)/monteur/inloggen/actions.ts` with a `loginMechanic` server action that:
  - Calls `payload.login({ collection: 'mechanics', data: { email, password } })` via the Payload local API
  - On success, sets a `mechanic-token` cookie (httpOnly, secure in production, path `/`, sameSite `lax`) with the returned JWT token
  - Redirects to `/monteur` using `redirect()` from `next/navigation`
  - On failure, returns a Dutch error message (e.g., "Ongeldige inloggegevens." or "Account is niet actief. Wacht op goedkeuring van een beheerder.")
  - Uses `useActionState` pattern matching the existing signup page
- Create `apps/admin/src/app/(frontend)/monteur/inloggen/styles.css` reusing the dark theme form patterns from `monteur/aanmelden/styles.css`
- Add a link "Nog geen account? Registreren" pointing to `/monteur/aanmelden`
- Create a shared auth helper at `apps/admin/src/lib/mechanic-auth.ts` that exports a `getMechanic()` function:
  - Reads the `mechanic-token` cookie
  - Verifies the JWT using `jsonwebtoken` (already a Payload dependency) with `process.env.PAYLOAD_SECRET`
  - Checks that `decoded.collection === 'mechanics'`
  - Fetches and returns the mechanic doc via `payload.findByID({ collection: 'mechanics', id: decoded.id })`
  - Returns `null` if any step fails
- Read the existing signup page (`monteur/aanmelden/page.tsx`) and actions (`monteur/aanmelden/actions.ts`) for pattern reference
- Read the existing styles (`monteur/aanmelden/styles.css`) to match the visual design
- Read `apps/admin/src/collections/Mechanics.ts` to understand the collection schema and auth hooks (especially the `beforeLogin` hook that blocks non-active accounts)

### 2. Build Dashboard Layout & Profile Page

- **Task ID**: build-dashboard
- **Depends On**: build-login-page (needs the `getMechanic()` auth helper)
- **Assigned To**: builder-dashboard
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx`:
  - Import and call `getMechanic()` from `@/lib/mechanic-auth`
  - If no mechanic returned, `redirect('/monteur/inloggen')`
  - Render sidebar + content area layout
  - Pass mechanic data to children via props or by letting children call `getMechanic()` themselves
  - Sidebar contains: platform name/logo at top, mechanic bedrijfsnaam, nav links (Profiel as active), and "Uitloggen" button at bottom
  - Sidebar is fixed-width on desktop (~260px), full-width on mobile with a collapsible/toggle pattern
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/page.tsx`:
  - Default dashboard view showing the mechanic's profile
  - Display mode: show all profile fields in a clean card layout (bedrijfsnaam, kvkNummer, contactpersoon, email, telefoon, adres, straal, status)
  - Status shown as a badge with appropriate color (pending=yellow, active=green, rejected=red) and Dutch label
  - "Bewerken" button to toggle edit mode
  - Edit mode: form pre-filled with current values for editable fields (contactpersoon, telefoon, adres, straal, bedrijfsnaam). Email, KVK, and status are read-only.
  - Uses `useActionState` for the edit form submission
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/actions.ts`:
  - `updateProfile` server action: verifies mechanic auth, calls `payload.update({ collection: 'mechanics', id, data })` with the editable fields
  - `logout` server action: clears the `mechanic-token` cookie and redirects to `/monteur/inloggen`
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/styles.css`:
  - Dashboard layout styles (sidebar + content grid/flex)
  - Sidebar styles: dark background slightly lighter than page bg, nav items, active state, logout button
  - Profile card styles: field labels + values layout, status badge, edit button
  - Profile form styles: reuse input/button patterns from signup styles
  - Responsive: sidebar becomes top nav or collapsible on screens < 768px
- Read the mechanic auth helper at `apps/admin/src/lib/mechanic-auth.ts` to understand how to get the current mechanic
- Read `apps/admin/src/collections/Mechanics.ts` to know all field names, labels, and which are editable
- Read existing styles (`(frontend)/styles.css` and `monteur/aanmelden/styles.css`) for design consistency
- Read the signup page for `useActionState` pattern reference

### 3. Cross-Link Login and Signup Pages

- **Task ID**: cross-link-pages
- **Depends On**: build-login-page, build-dashboard
- **Assigned To**: builder-dashboard
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Add a link on the signup success page: "Al een account? Inloggen" linking to `/monteur/inloggen`
- Add a link on the signup form page below the submit button: "Al een account? Log hier in" linking to `/monteur/inloggen`
- Verify the login page already has a link to `/monteur/aanmelden`

### 4. Validate All Work

- **Task ID**: validate-all
- **Depends On**: build-login-page, build-dashboard, cross-link-pages
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify login page exists at `apps/admin/src/app/(frontend)/monteur/inloggen/page.tsx` with Dutch text
- Verify login server action uses `payload.login({ collection: 'mechanics' })` and sets `mechanic-token` cookie
- Verify auth helper at `apps/admin/src/lib/mechanic-auth.ts` properly verifies JWT and fetches mechanic doc
- Verify dashboard layout at `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx` checks auth and redirects if unauthenticated
- Verify dashboard layout has sidebar with nav and content area
- Verify profile page displays all mechanic fields and supports edit mode
- Verify profile update action validates auth before updating
- Verify logout action clears cookie and redirects
- Verify all UI text is in Dutch
- Verify styling matches existing dark theme (black bg, white text, consistent form inputs)
- Verify responsive layout works (sidebar behavior on mobile)
- Verify cross-links between login and signup pages exist
- Run `npm run build -w @laadmaar/admin` to verify TypeScript compilation
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] Login page at `/monteur/inloggen` with email/password form in Dutch
- [ ] Login server action authenticates via Payload mechanics collection and sets httpOnly cookie
- [ ] Login errors shown in Dutch (invalid credentials, inactive account)
- [ ] Auth helper (`getMechanic()`) verifies JWT token and returns mechanic document
- [ ] Dashboard layout at `/monteur/(dashboard)/` with left sidebar and right content area
- [ ] Unauthenticated visitors redirected to `/monteur/inloggen`
- [ ] Sidebar shows platform branding, mechanic name, nav links, and logout button
- [ ] Profile page is the default dashboard view showing all mechanic fields
- [ ] Status displayed as colored badge with Dutch label (In afwachting/Actief/Afgewezen)
- [ ] Profile edit mode allows updating: contactpersoon, telefoon, adres, straal, bedrijfsnaam
- [ ] Email, KVK nummer, and status are read-only in edit mode
- [ ] Profile update server action verifies auth and updates via Payload local API
- [ ] Logout clears mechanic-token cookie and redirects to login
- [ ] Cross-links between login and signup pages
- [ ] All UI text is in Dutch
- [ ] Responsive design: sidebar adapts for mobile screens
- [ ] `npm run build -w @laadmaar/admin` compiles without errors

## Validation Commands

Execute these commands to validate the task is complete:

- `npm run build -w @laadmaar/admin` -- Verify TypeScript compilation succeeds
- `find apps/admin/src/app/\(frontend\)/monteur/inloggen -type f` -- Verify login page files exist
- `find apps/admin/src/app/\(frontend\)/monteur/\(dashboard\) -type f` -- Verify dashboard files exist
- `test -f apps/admin/src/lib/mechanic-auth.ts && echo "Auth helper exists"` -- Verify auth helper exists
- `grep -r "mechanic-token" apps/admin/src/` -- Verify cookie name is used consistently across login, auth helper, and logout

## Notes

- **Payload 3 multi-collection auth**: Each auth-enabled collection gets its own auth endpoints. The `payload.auth({ headers })` call checks the default admin user collection (Users). For mechanics, we use a separate JWT cookie (`mechanic-token`) and verify it manually. This keeps the two auth systems independent.
- **Cookie naming**: Using `mechanic-token` instead of `payload-token` to avoid conflicts with the admin Users auth cookie. This is important since both collections use JWT auth but should have separate sessions.
- **JWT verification**: Payload 3 uses `jsonwebtoken` internally. The JWT payload structure is `{ id, collection, email, iat, exp }`. We verify using `PAYLOAD_SECRET` from env.
- **Future extensibility**: The sidebar layout is designed to accommodate additional nav items (Opdrachten, Planning, Instellingen) without restructuring. Each would be a new page under `(dashboard)/`.
- **No UI framework**: Matches existing pattern of plain CSS with the dark theme. No Tailwind, no shadcn, no component library.
