# Plan: Mechanic Opdrachten View (Qualified Leads)

## Task Description

Create an "Opdrachten" (assignments) view in the mechanic dashboard that displays all leads with state "qualified". The view must support toggling between a list view and a map view. Mechanics should only see qualified leads. The sidebar navigation item "Opdrachten" (currently disabled) must become an active link.

## Objective

When complete, authenticated mechanics can navigate to `/monteur/opdrachten` and see all qualified leads in either a list or map view, with a toggle to switch between the two.

## Problem Statement

Mechanics currently have no visibility into available assignments. Qualified leads exist in the system but are only accessible to operators via the admin panel. Mechanics need a dedicated view to browse these leads.

## Solution Approach

1. **Update Leads access control** to allow authenticated mechanics to read leads filtered to `state: "qualified"` only
2. **Create a server action** to fetch qualified leads via Payload's local API
3. **Build the Opdrachten page** with a client component that toggles between list and map views
4. **Extend the existing MapView component** to support lead markers (not just radius circles)
5. **Update the sidebar** to link "Opdrachten" to the new page

## Relevant Files

Use these files to complete the task:

- `apps/admin/src/collections/Leads.ts` -- Update `read` access to allow mechanics to see qualified leads
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx` -- Update sidebar nav to link "Opdrachten"
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/styles.css` -- Add styles for opdrachten page (list view, map view, toggle)
- `apps/admin/src/app/(frontend)/monteur/aanmelden/MapView.tsx` -- Reference for Leaflet map patterns (react-leaflet already installed)
- `apps/admin/src/lib/mechanic-auth.ts` -- Used to get authenticated mechanic in server actions
- `apps/admin/src/payload-types.ts` -- TypeScript types for Lead, Mechanic
- `apps/admin/src/access/isOperator.ts` -- Existing access control pattern

### New Files

- `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/page.tsx` -- Server component: fetches qualified leads, renders OpdrachtenView
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/actions.ts` -- Server action to fetch qualified leads
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/opdrachten-view.tsx` -- Client component: list/map toggle, list view, renders map
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/opdrachten-map.tsx` -- Client component: Leaflet map with lead markers
- `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/styles.css` -- Styles for opdrachten views

## Implementation Phases

### Phase 1: Foundation (Backend Access)

Update the Leads collection `read` access so authenticated mechanics can read leads, but with a server-side filter restricting results to `state: "qualified"`. This uses Payload's access control constraint pattern (returning a `where` query instead of boolean).

### Phase 2: Core Implementation (Opdrachten Page)

Build the opdrachten page with:

- Server action that calls `payload.find({ collection: 'leads', where: { state: { equals: 'qualified' } } })`
- Server component page that fetches data and passes to client component
- Client component with toggle state (`list` | `map`)
- List view: card-based layout showing lead name, address, city
- Map view: Leaflet map with markers for each lead that has lat/lng coordinates

### Phase 3: Integration & Polish

- Update sidebar layout to make "Opdrachten" an active link to `/monteur/opdrachten`
- Style everything to match the existing dark dashboard theme (semi-transparent whites, system-ui font)
- Mobile responsive: stack toggle and list, full-width map

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You're responsible for deploying the right team members with the right context to execute the plan.
- IMPORTANT: You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members to the building, validating, testing, deploying, and other tasks.

### Team Members

- Specialist
  - Name: builder-backend
  - Role: Update Leads collection access control to allow mechanics to read qualified leads
  - Agent Type: backend-engineer
  - Resume: true

- Specialist
  - Name: builder-frontend
  - Role: Build the opdrachten page (server component, client components, server action, styles, sidebar update)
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

### 1. Update Leads Access Control

- **Task ID**: update-leads-access
- **Depends On**: none
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: true (can run alongside nothing initially)
- Update `apps/admin/src/collections/Leads.ts` read access:
  - Keep `isOperator` for full access (operators see all leads)
  - Add mechanic access: if the user is a mechanic (check `'kvkNummer' in user`), return a where constraint `{ state: { equals: 'qualified' } }` so they can only read qualified leads
  - The access function pattern: return `true` for operators, return `{ state: { equals: 'qualified' } }` for mechanics, return `false` for unauthenticated
- Do NOT change create, update, or delete access (those remain operator-only)

### 2. Create Server Action for Fetching Qualified Leads

- **Task ID**: create-fetch-action
- **Depends On**: update-leads-access
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/actions.ts`
- `'use server'` directive
- Export `async function getQualifiedLeads()` that:
  - Calls `getMechanic()` to verify auth, redirects to `/monteur/inloggen` if not authenticated
  - Uses `getPayload({ config: await config })` to get payload instance
  - Calls `payload.find({ collection: 'leads', where: { state: { equals: 'qualified' } }, limit: 100 })` with `overrideAccess: false` and pass the mechanic user so access control applies
  - Returns the leads array
- Follow the exact patterns from `apps/admin/src/app/(frontend)/monteur/(dashboard)/actions.ts` for imports and payload initialization

### 3. Build Opdrachten Page and Components

- **Task ID**: build-opdrachten-page
- **Depends On**: create-fetch-action
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/page.tsx`:
  - Server component
  - Calls `getMechanic()`, redirects if not auth
  - Fetches qualified leads via payload local API directly (server component can do this)
  - Passes leads to `<OpdrachtenView leads={leads} />`
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/opdrachten-view.tsx`:
  - `'use client'` component
  - Props: `{ leads: Lead[] }` (import Lead from payload-types)
  - State: `view: 'list' | 'map'` defaulting to `'list'`
  - Render toggle buttons at top (Lijst / Kaart)
  - When `view === 'list'`: render lead cards with name, address, city
  - When `view === 'map'`: render `<OpdrachtenMap leads={leads} />` using dynamic import with `ssr: false` (Leaflet requires this, same pattern as existing MapView usage)
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/opdrachten-map.tsx`:
  - `'use client'` component
  - Props: `{ leads: Lead[] }`
  - Uses `react-leaflet` (MapContainer, TileLayer, Marker, Popup)
  - Fix Leaflet icon issue same as in `MapView.tsx`
  - Center map on Netherlands (52.1326, 5.2913), zoom 7
  - Place a Marker for each lead that has latitude and longitude
  - Each marker has a Popup showing lead name and address
- Create `apps/admin/src/app/(frontend)/monteur/(dashboard)/opdrachten/styles.css`:
  - Match dashboard dark theme (rgba whites, system-ui)
  - `.opdrachten h1` -- page title
  - `.opdrachten-toggle` -- flex row with two toggle buttons
  - `.opdrachten-toggle-btn` -- base button style (transparent bg, white text, border)
  - `.opdrachten-toggle-btn.active` -- active state (white bg, black text)
  - `.opdrachten-list` -- grid/flex layout for lead cards
  - `.opdrachten-card` -- bordered card with padding matching profile-card style
  - `.opdrachten-card-name` -- lead name (bold)
  - `.opdrachten-card-detail` -- address/city (smaller, muted)
  - `.opdrachten-map-container` -- full width, fixed height (e.g. 500px, or calc to fill), border-radius
  - `.opdrachten-empty` -- empty state message
  - Mobile responsive adjustments

### 4. Update Sidebar Navigation

- **Task ID**: update-sidebar
- **Depends On**: build-opdrachten-page
- **Assigned To**: builder-frontend
- **Agent Type**: frontend-specialist
- **Parallel**: false
- In `apps/admin/src/app/(frontend)/monteur/(dashboard)/layout.tsx`:
  - Change `<span className="sidebar-nav-item disabled">Opdrachten</span>` to `<a href="/monteur/opdrachten" className="sidebar-nav-item">Opdrachten</a>`
  - The `active` class should be applied based on the current path (use `usePathname` or keep it simple and not highlight active for now since the layout is a server component -- just remove the `disabled` class and make it a link)

### 5. Validate All Work

- **Task ID**: validate-all
- **Depends On**: update-leads-access, create-fetch-action, build-opdrachten-page, update-sidebar
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify Leads access control correctly restricts mechanics to qualified leads only
- Verify the opdrachten page server component fetches and passes data correctly
- Verify the client component toggle works between list and map views
- Verify the map component uses dynamic import with `ssr: false`
- Verify Leaflet icon fix is applied
- Verify styles match the existing dashboard dark theme
- Verify the sidebar links to `/monteur/opdrachten`
- Verify no security issues (mechanics cannot see non-qualified leads)
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] Mechanics can navigate to `/monteur/opdrachten` from the sidebar
- [ ] The page displays all leads with `state: "qualified"`
- [ ] Toggle switches between list view and map view
- [ ] List view shows lead name, address, and city in card format
- [ ] Map view shows markers for leads with lat/lng on a Leaflet map
- [ ] Marker popups display lead name and address
- [ ] Mechanics cannot access leads with states other than "qualified" (access control enforced)
- [ ] Unauthenticated users are redirected to login
- [ ] Styles match the existing dashboard dark theme
- [ ] Page is mobile responsive
- [ ] No TypeScript errors

## Validation Commands

Execute these commands to validate the task is complete:

- `cd apps/admin && npx tsc --noEmit` -- Verify no TypeScript errors
- `cd apps/admin && npm run build` -- Verify the project builds without errors
- `grep -r "qualified" apps/admin/src/collections/Leads.ts` -- Verify access control references qualified state

## Notes

- Leaflet requires `ssr: false` dynamic imports in Next.js -- the map component must be loaded client-side only
- The existing `MapView.tsx` in the aanmelden folder uses `react-leaflet` with the Leaflet icon fix pattern -- follow the same approach
- The Leads collection already has `latitude` and `longitude` fields populated via PDOK geocoding on address change
- Access control uses Payload's constraint pattern: returning a `where` object instead of `true`/`false` filters results server-side
- The dashboard uses plain CSS (no Tailwind), dark theme with `rgba(255, 255, 255, ...)` values
