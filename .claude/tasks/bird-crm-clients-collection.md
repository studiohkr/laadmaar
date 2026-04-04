# Plan: Bird.com CRM Integration with Dedicated Clients Collection

## Task Description

Integrate Bird.com (formerly MessageBird) as the CRM and messaging service for client contacts. This involves:

1. **Splitting the `Users` collection** -- extract `client` role users into a dedicated `Clients` auth collection (mirroring how `Mechanics` is already separated from `Users`)
2. **Building a Bird.com integration layer** -- sync client contacts to Bird and enable messaging (WhatsApp, SMS, email) through their unified API
3. **Establishing the Lead-to-Client conversion flow** -- when a Lead is onboarded, they become a Client record synced to Bird

## Objective

After this plan is complete:

- `Users` collection contains only operators (platform admins)
- `Clients` is a new auth-enabled collection for end consumers, following the `Mechanics` pattern
- Client records sync bidirectionally to Bird.com contacts via API
- Operators can send messages to clients through Bird channels from the admin panel
- Seed data is updated to reflect the new structure

## Problem Statement

The current `Users` collection conflates two distinct personas (operators and clients) into a single role-based collection. This creates:

- Awkward role-checking in access control (`'role' in user && user.role === 'operator'`)
- No clean integration surface for syncing client data to external CRM
- Inconsistency with the `Mechanics` collection pattern (which is already separated)

Meanwhile, client communication (WhatsApp, SMS, email) has no programmatic infrastructure -- it's manual.

## Solution Approach

1. **Collection separation**: Create `Clients` collection with auth, matching the `Mechanics` pattern. Simplify `Users` to operators-only (remove the `role` field entirely).
2. **Bird.com service**: Build a thin service module using `fetch` against Bird's REST API (`api.bird.com`). No SDK exists for Node.js -- the legacy `messagebird` npm package targets the old API and is incompatible.
3. **Sync via Payload hooks**: `afterChange` hook on `Clients` creates/updates Bird contacts. Store Bird `contactId` back on the Payload document.
4. **Messaging endpoint**: Custom Payload endpoint for operators to send messages via Bird channels.

### Architecture Decision: Why Split Users?

| Factor                 | Shared `Users` with roles              | Separate `Clients` collection                               |
| ---------------------- | -------------------------------------- | ----------------------------------------------------------- |
| Pattern consistency    | Inconsistent (Mechanics is separate)   | Consistent across all personas                              |
| Bird.com sync boundary | Requires role filtering                | Clean -- entire collection syncs                            |
| Field evolution        | Client fields pollute operator records | Each persona owns its schema                                |
| Access control         | Role-checking branching                | Simple collection-level rules                               |
| Admin panel            | Mixed list, hidden from non-operators  | Grouped under "Klanten"                                     |
| Auth routing           | Single auth collection                 | Multiple auth collections (already the case with Mechanics) |

**Verdict**: Split. The codebase already established this pattern with Mechanics.

## Relevant Files

Use these files to complete the task:

- `apps/admin/src/collections/Users.ts` -- Remove `client` role, simplify to operators-only. Remove `role` field entirely since only operators will exist here.
- `apps/admin/src/collections/Mechanics.ts` -- Reference pattern for a separate auth-enabled collection with its own access control and hooks.
- `apps/admin/src/collections/Leads.ts` -- References `'role' in user` checks that may need updating. Also the upstream source for client conversion.
- `apps/admin/src/collections/MechanicAvailability.ts` -- References `'role' in user` checks that need updating.
- `apps/admin/src/payload.config.ts` -- Register new `Clients` collection, keep `Users` as admin auth collection.
- `apps/admin/src/access/isOperator.ts` -- Simplify: if user is in `users` collection, they're an operator (no role check needed).
- `apps/admin/src/access/isOperatorOrSelf.ts` -- Update to work without role field.
- `apps/admin/src/seed.ts` -- Move client seed user to `clients` collection. Add Bird-related seed data.
- `apps/admin/src/payload-types.ts` -- Will be regenerated after collection changes.

### New Files

- `apps/admin/src/collections/Clients.ts` -- New auth-enabled collection for client contacts with Bird.com sync hooks.
- `apps/admin/src/services/bird.ts` -- Bird.com API service module (contact CRUD, messaging).
- `apps/admin/src/services/bird.types.ts` -- TypeScript types for Bird API request/response shapes.
- `apps/admin/src/migrations/<timestamp>_split_clients_collection.ts` -- Database migration for the schema change.

## Implementation Phases

### Phase 1: Foundation

1. Create the `Clients` collection definition with auth, client-specific fields, and Bird-related fields (`birdContactId`)
2. Simplify `Users` collection to operators-only (remove `role` field and select options)
3. Update all access control functions that check for `role === 'operator'` to use collection-based identity detection
4. Update `payload.config.ts` to register the new collection
5. Run migration

### Phase 2: Core Implementation

1. Build the Bird.com API service module with typed interfaces:
   - Contact CRUD (create, update, delete)
   - Message sending (unified endpoint across SMS/WhatsApp/email)
   - Error handling with meaningful messages
2. Add `afterChange` hook on `Clients` to sync to Bird contacts
3. Add `afterDelete` hook on `Clients` to remove Bird contact
4. Store Bird `contactId` back on the Payload document after creation
5. Update seed data

### Phase 3: Integration & Polish

1. Create custom Payload endpoint on Clients for operators to send messages
2. Update Leads collection access control references
3. Generate TypeScript types (`npm run generate:types`)
4. Validate all access patterns still work correctly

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
  - Name: backend-collections
  - Role: Create Clients collection, update Users collection, update access control, update payload config, update seed data, run migration
  - Agent Type: backend-engineer
  - Resume: true

- Specialist
  - Name: backend-bird-service
  - Role: Build Bird.com API service module (contact CRUD, messaging), add sync hooks on Clients collection, create messaging endpoint
  - Agent Type: backend-engineer
  - Resume: true

- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

- IMPORTANT: Execute every step in order, top to bottom. Each task maps directly to a `TaskCreate` call.
- Before you start, run `TaskCreate` to create the initial task list that all team members can see and execute.

### 1. Create Clients Collection & Update Users

- **Task ID**: create-clients-update-users
- **Depends On**: none
- **Assigned To**: backend-collections
- **Agent Type**: backend-engineer
- **Parallel**: false (foundation for everything else)
- Create `apps/admin/src/collections/Clients.ts`:
  - `slug: 'clients'`
  - `auth: true`
  - `admin.useAsTitle: 'name'`
  - `admin.group: 'Klanten'`
  - `admin.defaultColumns: ['name', 'email', 'city', 'phone']`
  - Fields: `name` (text, required), `email` (email -- provided by auth), `phone` (text), `address` (text), `city` (text), `latitude` (number, readOnly sidebar), `longitude` (number, readOnly sidebar), `birdContactId` (text, readOnly sidebar, admin description: 'Bird.com contact ID')
  - Access: `create: () => true` (self-signup), `read: isOperatorOrSelf`, `update: isOperatorOrSelf`, `delete: isOperator`, `admin: isOperator` (clients don't access admin panel)
  - Geocoding `beforeChange` hook (same pattern as Mechanics and Leads -- use PDOK API)
- Update `apps/admin/src/collections/Users.ts`:
  - Remove the `role` field entirely (no more select with operator/client)
  - Remove the `phone` field (operators don't need it here)
  - Simplify `admin.hidden` to `false` (always visible to authenticated users, since only operators can auth into this collection)
  - Simplify access: `admin: () => true`, `create: isOperator`, `read: isOperator`, `update: isOperatorOrSelf`, `delete: isOperator`
- Update `apps/admin/src/access/isOperator.ts`:
  - Change detection: check if user exists and is from the `users` collection. Since the `req.user` in Payload includes `collection` info, check for the presence of the `role` field OR use collection-based check. The simplest: keep checking `'role' in user` but since Users no longer has a role field, instead check that the user exists AND they're NOT from mechanics or clients collection. Actually, the cleanest approach: since Users is the admin auth collection and only operators are in it, `isOperator` just checks that the user's collection is 'users'. Payload's `req.user` includes the `collection` property.
  - New implementation: `return user != null && user.collection === 'users'`
- Update `apps/admin/src/access/isOperatorOrSelf.ts`:
  - Use `user.collection === 'users'` for operator check instead of role check
- Update all `({ req: { user } }) => { ... 'role' in user && user.role === 'operator' ... }` inline access checks in:
  - `Mechanics.ts` (read, update, delete, status field access)
  - `MechanicAvailability.ts` (create, read, update, delete)
  - `Leads.ts` (read, update access)
  - `Users.ts` (admin, role field access)
  - Replace all `'role' in user && user.role === 'operator'` with `user.collection === 'users'`
- Update `apps/admin/src/payload.config.ts`:
  - Import and register `Clients` collection
  - Keep `Users` as `admin.user`
- Update `apps/admin/src/seed.ts`:
  - Move the client seed user (`client@laadmaar.nl`) from `users` to `clients` collection
  - Remove the `role` field from operator seed user (no longer exists)
- Run `npx payload migrate:create split_clients_collection` to generate migration
- Run migration with `npx payload migrate`
- Run `npm run generate:types` to regenerate TypeScript types

### 2. Build Bird.com API Service Module

- **Task ID**: build-bird-service
- **Depends On**: create-clients-update-users
- **Assigned To**: backend-bird-service
- **Agent Type**: backend-engineer
- **Parallel**: false (needs Clients collection to exist)
- Create `apps/admin/src/services/bird.types.ts` with TypeScript interfaces:
  - `BirdContact` -- `{ id: string; displayName: string; identifiers: BirdIdentifier[]; attributes: Record<string, unknown> }`
  - `BirdIdentifier` -- `{ id: string; key: string; value: string }`
  - `BirdMessage` -- `{ id: string; status: string }`
  - `BirdCreateContactPayload` -- request body for creating contacts
  - `BirdSendMessagePayload` -- request body for sending messages
  - `BirdConfig` -- `{ apiKey: string; workspaceId: string; organizationId: string; smsChannelId?: string; whatsappChannelId?: string; emailChannelId?: string }`
- Create `apps/admin/src/services/bird.ts`:
  - Export a `BirdService` class instantiated with `BirdConfig`
  - All methods use `fetch` against `https://api.bird.com` with `Authorization: AccessKey <key>` header
  - Methods:
    - `createContact(data: { name, email, phone, city?, payloadClientId })` -- POST to `/workspaces/{wId}/contacts`, then add identifiers (email, phone, custom:payloadClientId)
    - `updateContact(contactId: string, data)` -- PATCH to `/workspaces/{wId}/contacts/{contactId}`
    - `deleteContact(contactId: string)` -- DELETE
    - `sendMessage(channelId: string, identifierValue: string, body: { type: 'text', text: string })` -- POST to `/workspaces/{wId}/channels/{channelId}/messages`
  - Error handling: throw typed errors with Bird API error messages
- Add environment variables to `apps/admin/.env.example`:
  - `BIRD_API_KEY`
  - `BIRD_WORKSPACE_ID`
  - `BIRD_ORGANIZATION_ID`
  - `BIRD_SMS_CHANNEL_ID`
  - `BIRD_WHATSAPP_CHANNEL_ID`
  - `BIRD_EMAIL_CHANNEL_ID`

### 3. Add Bird Sync Hooks to Clients Collection

- **Task ID**: add-bird-sync-hooks
- **Depends On**: build-bird-service
- **Assigned To**: backend-bird-service
- **Agent Type**: backend-engineer
- **Parallel**: false (needs Bird service)
- Add `afterChange` hook to `Clients` collection:
  - On `create`: call `birdService.createContact()`, then update the Payload doc with the returned `birdContactId` (use `req.payload.update` with `overrideAccess: true`)
  - On `update`: if `birdContactId` exists, call `birdService.updateContact()`
  - Guard: only sync if `BIRD_API_KEY` env var is set (allows local dev without Bird)
  - Non-blocking: wrap in try/catch, log errors but don't fail the Payload operation
- Add `afterDelete` hook to `Clients` collection:
  - If `birdContactId` exists, call `birdService.deleteContact()`
  - Non-blocking: wrap in try/catch

### 4. Create Messaging Endpoint

- **Task ID**: create-messaging-endpoint
- **Depends On**: add-bird-sync-hooks
- **Assigned To**: backend-bird-service
- **Agent Type**: backend-engineer
- **Parallel**: false (needs hooks working)
- Add custom endpoint to `Clients` collection:
  - `POST /api/clients/:id/send-message`
  - Auth: require operator (check `req.user.collection === 'users'`)
  - Body: `{ channel: 'sms' | 'whatsapp' | 'email', message: string }`
  - Resolve the channel ID from env vars based on channel type
  - Resolve the identifier value (phone for SMS/WhatsApp, email for email) from the client record
  - Call `birdService.sendMessage()`
  - Return `{ success: true, messageId }` or error

### 5. Validate All Changes

- **Task ID**: validate-all
- **Depends On**: create-clients-update-users, build-bird-service, add-bird-sync-hooks, create-messaging-endpoint
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify TypeScript compiles without errors
- Verify no remaining references to `user.role` or `'role' in user` in access checks (should all be `user.collection === 'users'`)
- Verify `Clients` collection has all required fields and access patterns
- Verify `Users` collection no longer has `role` field
- Verify seed data creates operator in `users` and client in `clients`
- Verify Bird service handles missing env vars gracefully (no crash on local dev)
- Verify `payload.config.ts` registers all collections correctly
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- [ ] `Users` collection contains only operators; no `role` field exists
- [ ] `Clients` collection exists with auth, client-specific fields, and `birdContactId`
- [ ] `Clients` collection is grouped under "Klanten" in admin panel
- [ ] All inline `'role' in user && user.role === 'operator'` checks replaced with `user.collection === 'users'`
- [ ] `isOperator` and `isOperatorOrSelf` access functions use collection-based detection
- [ ] Bird.com service module exists with contact CRUD and message sending
- [ ] `afterChange` hook on Clients syncs to Bird (when API key is configured)
- [ ] `afterDelete` hook on Clients removes Bird contact
- [ ] Bird sync is non-blocking (errors logged, not thrown)
- [ ] Bird sync is skipped when `BIRD_API_KEY` is not set
- [ ] Custom endpoint exists for operators to send messages via Bird
- [ ] Seed data creates operator in `users`, client in `clients`
- [ ] TypeScript compiles without errors (`npm run build` passes in admin app)
- [ ] No remaining references to `enum_users_role` with 'client' value in active code

## Validation Commands

Execute these commands to validate the task is complete:

- `cd apps/admin && npx tsc --noEmit` -- Verify TypeScript types are correct
- `cd apps/admin && npm run build` -- Verify the project builds without errors
- `grep -r "'role' in user" apps/admin/src/collections/ apps/admin/src/access/` -- Should return no results (all replaced with collection check)
- `grep -r "user.role" apps/admin/src/collections/ apps/admin/src/access/` -- Should return no results
- `grep -r "birdContactId" apps/admin/src/collections/Clients.ts` -- Should find the field definition

## Notes

- **Bird.com API auth**: Uses static `AccessKey` in Authorization header. Keys are created at `app.bird.com/settings/security/access-keys`. Store in `BIRD_API_KEY` env var.
- **Bird.com API base**: `https://api.bird.com`. The old `messagebird` npm package is incompatible -- do NOT use it.
- **WhatsApp 24-hour window**: After 24h of no customer activity, only approved template messages can be sent. This is a Bird/Meta limitation, not something we handle in code now but should be documented.
- **No Node.js SDK**: Bird has no official Node.js SDK for the new API. Use `fetch` directly.
- **Migration**: Since this involves removing a column (`role`) from `users` table and creating a new `clients` table, the Payload migration system handles this. Existing client users in the `users` table will need manual migration if there are real users (seed data is recreated).
- **Payload `req.user.collection`**: Payload includes a `collection` property on the authenticated user object, which tells you which collection they authenticated through. This is the cleanest way to distinguish user types across multiple auth collections.
