# Plan: Leads Collection

## Task Description

Create a new Payload CMS collection called "Leads" to store potential client leads. The collection will have two fields: `name` (text) and `city` (text). Leads represent potential customers interested in home EV charging station installation.

## Objective

A fully functional `Leads` collection registered in Payload CMS with `name` and `city` fields, following existing collection patterns and access control conventions.

## Relevant Files

- `apps/admin/src/collections/Users.ts` - Reference for collection pattern, access control imports
- `apps/admin/src/collections/Media.ts` - Reference for simple collection pattern
- `apps/admin/src/payload.config.ts` - Must register the new collection here
- `apps/admin/src/access/isOperator.ts` - Operator-only access function
- `apps/admin/src/payload-types.ts` - Will need regeneration after collection is added

### New Files

- `apps/admin/src/collections/Leads.ts` - The new Leads collection definition

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- IMPORTANT: You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members.

### Team Members

- Specialist
  - Name: builder-leads
  - Role: Create the Leads collection file and register it in the Payload config
  - Agent Type: backend-engineer
  - Resume: true
- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

### 1. Create Leads Collection and Register in Config

- **Task ID**: create-leads-collection
- **Depends On**: none
- **Assigned To**: builder-leads
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/collections/Leads.ts` following the existing collection patterns (see `Media.ts` and `Users.ts` for reference)
- Collection slug: `leads`
- Admin config: `useAsTitle: 'name'`, group under `'Leads'`
- Access control: operators can create/read/update/delete, public cannot access. Use `isOperator` from `../access/isOperator` for all CRUD operations.
- Fields:
  - `name` - type `text`, required
  - `city` - type `text`, required (label: `Plaats`)
- Import and add `Leads` to the `collections` array in `apps/admin/src/payload.config.ts`
- Run `npm run generate:types` from the admin workspace to regenerate `payload-types.ts`

### 2. Validate Implementation

- **Task ID**: validate-all
- **Depends On**: create-leads-collection
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify `Leads.ts` exists with correct fields (`name`, `city`), both required
- Verify access control uses `isOperator` for all operations
- Verify `payload.config.ts` imports and registers the Leads collection
- Verify `payload-types.ts` contains the Lead type
- Run `npm run build` from root to confirm no build errors
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- `apps/admin/src/collections/Leads.ts` exists with `name` (text, required) and `city` (text, required) fields
- Collection slug is `leads`
- Access control restricts all operations to operators only (using `isOperator`)
- `useAsTitle` is set to `name`
- Collection is registered in `payload.config.ts`
- `payload-types.ts` includes the generated Lead type
- Project builds without errors

## Validation Commands

- `cd apps/admin && npm run generate:types` - Regenerate Payload types
- `npm run build` - Verify the project builds without errors

## Notes

- Dutch labels are used in this project (e.g., `Plaats` for city), matching the pattern in Mechanics collection
- This is a minimal collection -- additional fields (email, phone, address, status) can be added later
