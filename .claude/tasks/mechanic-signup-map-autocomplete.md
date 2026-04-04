# Plan: Mechanic Signup Form - Map View & Address Autocomplete

## Task Description

Enhance the `/monteur/aanmelden` mechanic signup form with four features:

1. Address field autocomplete using real Dutch addresses
2. Split-pane layout: form on the left (small, golden ratio), interactive map on the right (large)
3. Range input with logical step values (10, 15, 25, 50, 100 km)
4. When range or address changes, the map pans to the address location and draws a circle representing the work radius

## Objective

Transform the signup form from a simple centered form into a split-pane layout with an interactive map that visualizes the mechanic's service area in real-time as they fill out the form.

## Problem Statement

The current signup form has no visual feedback for the work area. Mechanics type a free-text address with no validation or suggestions, and the radius is a plain number input with no constraints to practical values. There's no way to visually confirm the service area before submitting.

## Solution Approach

- **Address autocomplete**: Use the PDOK Locatieserver API (`/suggest` endpoint) which is already used in the backend `beforeChange` hook for geocoding. It's free, requires no API key, and is purpose-built for Dutch addresses. The frontend will call the `/suggest` endpoint for autocomplete suggestions, then use the `/lookup` endpoint to get coordinates for the selected address.
- **Map component**: Use **Leaflet** with **react-leaflet** and OpenStreetMap tiles. Free, no API key. The map component is client-side only (`'use client'` + dynamic import with `ssr: false`). Default view: Netherlands centered at `[52.1326, 5.2913]` zoom 7.
- **Split-pane layout**: Golden ratio (1:1.618). Form panel = `38.2%` width, Map panel = `61.8%` width. On mobile (< 768px), stack vertically with map below form.
- **Range input**: Replace the `<input type="number">` with a set of radio buttons or a `<select>` with values: `10, 15, 25, 50, 100` km. Default remains 25.
- **Circle visualization**: When an address is selected (coordinates available) and a radius is set, draw a `L.Circle` on the map centered on the coordinates with the radius in meters. Animate/transition the map to the location.

## Relevant Files

- `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx` - Current signup form, needs split-pane layout refactor, address autocomplete, and range input changes
- `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css` - Current form styles, needs split-pane layout styles
- `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts` - Server action, needs `latitude` and `longitude` added to form submission so the backend hook doesn't need to re-geocode
- `apps/admin/src/collections/Mechanics.ts` - Mechanics collection with existing PDOK geocoding hook (reference for API usage)
- `apps/admin/src/app/(frontend)/layout.tsx` - Root layout (reference only)
- `apps/admin/src/app/(frontend)/styles.css` - Global styles (reference only, dark theme)
- `apps/admin/package.json` - Needs `leaflet`, `react-leaflet`, and `@types/leaflet` dependencies

### New Files

- `apps/admin/src/app/(frontend)/monteur/aanmelden/MapView.tsx` - Client-side map component using react-leaflet. Without props: shows Netherlands. With coordinates + radius: pans and draws circle.
- `apps/admin/src/app/(frontend)/monteur/aanmelden/AddressAutocomplete.tsx` - Client-side address autocomplete component using PDOK Locatieserver `/suggest` endpoint with debounced input and dropdown suggestions.

## Implementation Phases

### Phase 1: Foundation

- Install `leaflet`, `react-leaflet`, `@types/leaflet` as dependencies
- Create the `MapView` client component with default Netherlands view
- Ensure Leaflet CSS is loaded (import from `leaflet/dist/leaflet.css`)
- Verify the map renders correctly with SSR disabled (use `next/dynamic` with `ssr: false` in the page)

### Phase 2: Core Implementation

- Create the `AddressAutocomplete` component:
  - Debounced input (300ms) calling PDOK `/suggest` endpoint: `https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?q={query}&rows=5&fq=type:adres`
  - Dropdown list of suggestions
  - On select, call PDOK `/lookup` endpoint with the selected item's `id` to get coordinates
  - Extract lat/lng from the `centroide_ll` field (format: `POINT(lng lat)`)
  - Callback prop to pass selected address string + coordinates to parent
- Refactor `page.tsx`:
  - Replace plain address input with `AddressAutocomplete`
  - Replace number input for `straal` with radio buttons/select: values `[10, 15, 25, 50, 100]`
  - Add state for `coordinates` (lat/lng) and pass to `MapView`
  - Pass `straal` value to `MapView`
  - Add hidden inputs for `latitude` and `longitude` so they're submitted with the form
- Enhance `MapView` to accept optional `center` (lat/lng) and `radius` (km) props:
  - When both provided, pan/fly to location and render a `Circle` with radius in meters
  - When only center changes, fly to new location
  - When radius changes, update circle size

### Phase 3: Integration & Polish

- Refactor layout to split-pane:
  - Container: `display: flex`, full viewport height
  - Left panel (form): `flex: 0 0 38.2%` (golden ratio smaller portion)
  - Right panel (map): `flex: 0 0 61.8%` (golden ratio larger portion)
  - Mobile (< 768px): `flex-direction: column`, form full width on top, map below with fixed height
- Style the autocomplete dropdown to match existing dark theme
- Update `actions.ts` to pass latitude/longitude from form data to the `create` call (avoids redundant PDOK call in the backend hook)
- Test the full flow: type address, select suggestion, see map pan and circle, change radius, see circle update

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You're responsible for deploying the right team members with the right context to execute the plan.
- IMPORTANT: You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members to the building, validating, testing, deploying, and other tasks.

### Team Members

- Specialist
  - Name: builder-foundation
  - Role: Install dependencies, create the MapView component with default Netherlands view, verify SSR-disabled rendering
  - Agent Type: frontend-specialist
  - Resume: true

- Specialist
  - Name: builder-features
  - Role: Build AddressAutocomplete component, refactor page.tsx with split-pane layout, radio range input, coordinate state management, and MapView integration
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

### 1. Install Map Dependencies

- **Task ID**: install-deps
- **Depends On**: none
- **Assigned To**: builder-foundation
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Run `npm install leaflet react-leaflet --save -w apps/admin` and `npm install @types/leaflet --save-dev -w apps/admin`
- Verify packages are added to `apps/admin/package.json`

### 2. Create MapView Component

- **Task ID**: create-map-component
- **Depends On**: install-deps
- **Assigned To**: builder-foundation
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/app/(frontend)/monteur/aanmelden/MapView.tsx`
- Component must be a client component (`'use client'`)
- Import Leaflet CSS: `import 'leaflet/dist/leaflet.css'`
- Default view (no props): Netherlands centered at `[52.1326, 5.2913]`, zoom 7
- Props interface: `{ center?: { lat: number; lng: number }; radius?: number }` (radius in km)
- When `center` is provided, use `map.flyTo()` to animate to location
- When both `center` and `radius` are provided, render a `Circle` component with radius converted to meters
- Style the circle with a semi-transparent fill matching the dark theme
- Map container should fill its parent (`width: 100%`, `height: 100%`)
- Fix Leaflet's default marker icon issue in Next.js (delete `L.Icon.Default.prototype._getIconUrl` and set icon paths manually) - only needed if markers are used, but good practice
- Use OpenStreetMap tiles: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`

### 3. Create AddressAutocomplete Component

- **Task ID**: create-autocomplete
- **Depends On**: install-deps
- **Assigned To**: builder-features
- **Agent Type**: frontend-specialist
- **Parallel**: true (can run parallel with create-map-component)
- Create `apps/admin/src/app/(frontend)/monteur/aanmelden/AddressAutocomplete.tsx`
- Client component with debounced input (300ms delay)
- On input change (min 3 chars), fetch from PDOK suggest API: `https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?q=${query}&rows=5&fq=type:adres`
- Parse response: `response.highlighting` contains display strings, `response.docs` contains IDs
- Display suggestions in a dropdown below the input
- On suggestion click:
  - Fetch coordinates from PDOK lookup: `https://api.pdok.nl/bzk/locatieserver/search/v3_1/lookup?id=${id}`
  - Parse `centroide_ll` field: `POINT(lng lat)` format - note lng comes first
  - Call `onSelect` callback with `{ address: string, lat: number, lng: number }`
  - Close dropdown and set input value to selected address
- Style dropdown to match existing dark theme (black bg, white text, rgba borders)
- Close dropdown on click outside
- Props: `{ name: string; required?: boolean; placeholder?: string; onSelect: (result: { address: string; lat: number; lng: number }) => void }`
- The component must work as a form input - the selected address string should be submittable via form data (use a hidden input or the visible input's name attribute)

### 4. Refactor Page Layout & Form

- **Task ID**: refactor-page
- **Depends On**: create-map-component, create-autocomplete
- **Assigned To**: builder-features
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Refactor `apps/admin/src/app/(frontend)/monteur/aanmelden/page.tsx`:
  - Import `MapView` dynamically: `const MapView = dynamic(() => import('./MapView'), { ssr: false })`
  - Import `AddressAutocomplete` directly (it's already client-side)
  - Add state: `const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null)`
  - Add state: `const [straal, setStraal] = useState(25)`
  - Replace the plain address `<input>` with `<AddressAutocomplete>`, passing `onSelect` to capture coordinates
  - Replace the `<input type="number" name="straal">` with radio buttons or a styled select with options: `10, 15, 25, 50, 100` km
  - Add hidden inputs for `latitude` and `longitude` so they submit with the form
  - Wrap form and map in a split-pane container
  - Pass `coordinates` and `straal` to `MapView`
- Update `apps/admin/src/app/(frontend)/monteur/aanmelden/styles.css`:
  - `.signup-container`: change to `display: flex; flex-direction: row; height: 100vh; padding: 0;`
  - `.signup-form-wrapper`: `flex: 0 0 38.2%; overflow-y: auto; padding: 45px;` (scrollable if form is long)
  - New `.signup-map-panel`: `flex: 0 0 61.8%; position: relative;`
  - Mobile breakpoint (< 768px): stack vertically, form full width, map height ~50vh
  - Style the range radio buttons/select to match the dark theme
  - Style the autocomplete dropdown

### 5. Update Server Action

- **Task ID**: update-action
- **Depends On**: refactor-page
- **Assigned To**: builder-features
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Update `apps/admin/src/app/(frontend)/monteur/aanmelden/actions.ts`:
  - Extract `latitude` and `longitude` from form data
  - Pass them in the `data` object to `payload.create()`
  - This means the backend `beforeChange` hook's geocoding will be skipped (it only geocodes when `adres` changes AND coordinates aren't already set) - actually, looking at the hook, it always geocodes when adres changes. That's fine - the hook will overwrite with the same values, which is harmless. No changes needed to the hook.
  - Actually, just pass the coordinates through so they're stored. The hook will also run but that's idempotent.

### 6. Validate All Work

- **Task ID**: validate-all
- **Depends On**: install-deps, create-map-component, create-autocomplete, refactor-page, update-action
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify the project builds without errors: `cd apps/admin && npm run build`
- Verify TypeScript compiles: `cd apps/admin && npx tsc --noEmit`
- Verify all acceptance criteria are met by reading the implemented files
- Check that MapView defaults to Netherlands when no props are passed
- Check that golden ratio split is correctly implemented (38.2% / 61.8%)
- Check that range input only offers values: 10, 15, 25, 50, 100
- Check that AddressAutocomplete uses PDOK API correctly
- Check that mobile responsive breakpoint exists
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] Address input shows autocomplete suggestions from real Dutch addresses (PDOK Locatieserver)
- [ ] Selecting an address suggestion populates the field and extracts coordinates
- [ ] Page layout is split-pane: form left (38.2%), map right (61.8%) following golden ratio
- [ ] MapView component without props shows the Netherlands (centered ~52.13, 5.29, zoom 7)
- [ ] MapView component is client-side only (no SSR)
- [ ] Range input offers logical steps: 10, 15, 25, 50, 100 km (not free number input)
- [ ] Default range value is 25 km
- [ ] When address is selected and range is set, map pans to location and draws a circle
- [ ] Circle radius updates when range value changes
- [ ] Circle radius updates when address changes
- [ ] Layout is responsive: stacks vertically on mobile (< 768px)
- [ ] Dark theme is maintained across all new components
- [ ] Form submission still works correctly with all data including coordinates
- [ ] Project builds without TypeScript or build errors

## Validation Commands

Execute these commands to validate the task is complete:

- `cd /Users/jonas/jksd/laadmaar && npm run build -w apps/admin` - Verify the project builds without errors
- `cd /Users/jonas/jksd/laadmaar/apps/admin && npx tsc --noEmit` - Verify TypeScript compiles cleanly

## Notes

- The PDOK Locatieserver API is free and requires no API key. Documentation: https://api.pdok.nl/bzk/locatieserver/search/v3_1/ui/
- The `suggest` endpoint returns highlighted HTML in the suggestions - strip HTML tags for plain text display or render them for visual emphasis
- The `centroide_ll` field uses WKT format `POINT(longitude latitude)` - note that longitude comes FIRST
- Leaflet requires its CSS to be imported or the map tiles won't display correctly
- Next.js dynamic imports with `ssr: false` are required for Leaflet since it accesses `window`
- The existing `beforeChange` hook in Mechanics.ts will still run and geocode, but since we're also passing coordinates from the frontend, the values will be consistent
- OpenStreetMap tiles have a usage policy - for production, consider using a tile provider with higher limits, but for MVP this is fine
