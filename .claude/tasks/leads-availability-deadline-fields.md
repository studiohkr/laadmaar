# Plan: Add Availability & Deadline Fields to Leads

## Task Description

Add two new fields to the Leads collection and the `/aanvragen` public form:

1. **Availability** - a date range (two dates: start and end) indicating when the client is available for installation
2. **Deadline** - an optional single date field indicating the client's preferred deadline

Both fields need to be added to the Payload CMS Leads collection definition and to the public-facing `/aanvragen` form with proper Dutch labels and styling consistent with the existing form.

## Objective

When complete, leads will have availability and deadline data captured from the public form and visible/editable in the admin panel.

## Relevant Files

- `apps/admin/src/collections/Leads.ts` - Leads collection definition where new fields are added
- `apps/admin/src/app/(frontend)/aanvragen/page.tsx` - Public lead form UI (React client component)
- `apps/admin/src/app/(frontend)/aanvragen/actions.ts` - Server action that processes form submission
- `apps/admin/src/app/(frontend)/aanvragen/styles.css` - Form styles
- `apps/admin/src/payload-types.ts` - Auto-generated types (regenerated after collection change)

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members.

### Team Members

- Specialist
  - Name: builder-leads
  - Role: Implement the new fields in the Leads collection, update the form UI, server action, and styles
  - Agent Type: general-purpose
  - Resume: true

- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

### 1. Add Fields to Leads Collection

- **Task ID**: add-collection-fields
- **Depends On**: none
- **Assigned To**: builder-leads
- **Agent Type**: general-purpose
- **Parallel**: false
- Open `apps/admin/src/collections/Leads.ts`
- Add an `availability` field as a Payload `group` with two `date` sub-fields:
  - `availabilityFrom` (label: "Beschikbaar vanaf", type: `date`, required: false)
  - `availabilityTo` (label: "Beschikbaar tot", type: `date`, required: false)
  - The group label should be "Beschikbaarheid"
- Add a `deadline` field (label: "Deadline", type: `date`, required: false)
- Place both after the `address`/location fields and before the `state` field
- Add `availability` and `deadline` to `defaultColumns` in admin config

### 2. Update Form UI

- **Task ID**: update-form-ui
- **Depends On**: add-collection-fields
- **Assigned To**: builder-leads
- **Agent Type**: general-purpose
- **Parallel**: false
- Open `apps/admin/src/app/(frontend)/aanvragen/page.tsx`
- Add a new fieldset "Planning" after the "Locatie" fieldset containing:
  - Two date inputs for availability range: "Beschikbaar vanaf" and "Beschikbaar tot" (both optional, type="date")
  - One date input for "Deadline" (optional, type="date")
- Use the same styling patterns as existing fieldsets (`.lead-fieldset`)

### 3. Update Server Action

- **Task ID**: update-server-action
- **Depends On**: add-collection-fields
- **Assigned To**: builder-leads
- **Agent Type**: general-purpose
- **Parallel**: false
- Open `apps/admin/src/app/(frontend)/aanvragen/actions.ts`
- Extract `availabilityFrom`, `availabilityTo`, and `deadline` from formData
- Include them in the data object passed to `payload.create()`
- Dates should be passed as ISO strings or undefined if not provided

### 4. Regenerate Payload Types

- **Task ID**: regenerate-types
- **Depends On**: add-collection-fields
- **Assigned To**: builder-leads
- **Agent Type**: general-purpose
- **Parallel**: false
- Run `npm run generate:types` from the project root to regenerate `apps/admin/src/payload-types.ts`

### 5. Validate Implementation

- **Task ID**: validate-all
- **Depends On**: add-collection-fields, update-form-ui, update-server-action, regenerate-types
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify Leads.ts has correct field definitions (group with two dates + standalone date)
- Verify page.tsx has the new fieldset with three date inputs
- Verify actions.ts extracts and passes all three new values
- Verify the project builds without errors: `cd apps/admin && npx next build`
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] Leads collection has `availability` group field with `availabilityFrom` and `availabilityTo` date sub-fields
- [ ] Leads collection has `deadline` optional date field
- [ ] `/aanvragen` form displays a "Planning" fieldset with two date pickers for availability range and one for deadline
- [ ] Server action extracts and saves all three date values
- [ ] All date fields are optional (not required)
- [ ] Admin panel shows availability and deadline in the default columns
- [ ] Project builds without TypeScript errors
- [ ] Styling is consistent with existing form fieldsets

## Validation Commands

- `cd apps/admin && npx next build` - Verify the project builds without errors
- `npm run generate:types` - Regenerate types and ensure no errors

## Notes

- Payload CMS `date` fields store ISO date strings by default
- The Dutch labels follow the existing pattern in the codebase (e.g., "Naam", "Adres", "Status")
- Since tasks 2 and 3 both depend on understanding the collection structure but don't modify the same file, builder-leads can do them sequentially in one session using resume
