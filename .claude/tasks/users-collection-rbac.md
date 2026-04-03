# Plan: Users Collection with Role-Based Access Control

## Task Description

Update the existing Users collection in the Payload CMS admin app to support three roles: **operator** (admin), **client**, and **mechanic**. Implement access control so that only operators can access the Payload admin panel, while clients and mechanics can authenticate via the REST API for use in the frontend mechanics app. Create a seed script that populates the database with one user of each role.

## Objective

When complete, the system will have:

1. A Users collection with `operator`, `client`, and `mechanic` roles
2. Only `operator` users can log into the Payload admin panel
3. `client` and `mechanic` users can authenticate via the API (for frontend apps)
4. A seed script that creates one user per role for development

## Problem Statement

The current Users collection has a basic role field with `admin` and `monteur` options but no access control restrictions. All authenticated users can access the admin panel. The platform needs to restrict admin panel access to operators while allowing mechanics and clients to authenticate through the API for their respective frontend applications.

## Solution Approach

1. **Update the Users collection** - Change role options to `operator`, `client`, `mechanic`. Add access control functions that restrict collection CRUD operations based on role. Add `name` and `phone` fields for user profiles.
2. **Restrict admin panel access** - Use Payload's top-level `admin.access` config to check the user's role and only allow `operator` users into the admin panel. This is the canonical Payload 3 pattern - it blocks the admin UI login while keeping REST/GraphQL API auth working for all roles.
3. **Add access control helpers** - Create reusable access control functions (`isOperator`, `isOperatorOrSelf`) to keep collection access definitions clean.
4. **Create a seed script** - Use Payload's `onInit` hook in the config to seed users on first run when the database is empty.

## Relevant Files

- `apps/admin/src/collections/Users.ts` - Existing Users collection to be updated with new roles and access control
- `apps/admin/src/payload.config.ts` - Payload config to add admin panel access restriction and onInit seed hook

### New Files

- `apps/admin/src/access/isOperator.ts` - Access control helper: checks if user has operator role
- `apps/admin/src/access/isOperatorOrSelf.ts` - Access control helper: operator OR the user themselves
- `apps/admin/src/seed.ts` - Seed script function to create initial users

## Implementation Phases

### Phase 1: Foundation - Access Control Helpers

Create the access control utility functions that will be used throughout the collections:

**`apps/admin/src/access/isOperator.ts`**

```typescript
import type { Access } from "payload";

export const isOperator: Access = ({ req: { user } }) => {
  return user?.role === "operator";
};
```

**`apps/admin/src/access/isOperatorOrSelf.ts`**

```typescript
import type { Access } from "payload";

export const isOperatorOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (user.role === "operator") return true;
  return { id: { equals: user.id } };
};
```

### Phase 2: Core Implementation - Users Collection & Config

**Update `apps/admin/src/collections/Users.ts`:**

- Change role options from `admin`/`monteur` to `operator`/`client`/`mechanic`
- Default role should be `client` (most common signup)
- Add access control:
  - `create`: operators only (users are created by admins or via seed/API with proper auth)
  - `read`: operators can read all, others can only read themselves
  - `update`: operators can update all, others can only update themselves
  - `delete`: operators only
- Add `admin.hidden` function to hide the collection from non-operator users in the admin sidebar
- Add profile fields: `name` (text), `phone` (text, optional)

```typescript
import type { CollectionConfig } from "payload";
import { isOperator } from "../access/isOperator";
import { isOperatorOrSelf } from "../access/isOperatorOrSelf";

export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  admin: {
    useAsTitle: "email",
    hidden: ({ user }) => user?.role !== "operator",
  },
  access: {
    create: isOperator,
    read: isOperatorOrSelf,
    update: isOperatorOrSelf,
    delete: isOperator,
  },
  fields: [
    {
      name: "name",
      type: "text",
    },
    {
      name: "phone",
      type: "text",
    },
    {
      name: "role",
      type: "select",
      options: [
        { label: "Operator", value: "operator" },
        { label: "Client", value: "client" },
        { label: "Mechanic", value: "mechanic" },
      ],
      required: true,
      defaultValue: "client",
      access: {
        update: isOperator, // only operators can change roles
      },
    },
  ],
};
```

**Update `apps/admin/src/payload.config.ts`:**

- Add `admin.access` to restrict panel login to operators only
- Import and call the seed function from `onInit`

```typescript
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { Users } from "./collections/Users";
import { seed } from "./seed";

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "CHANGE-ME-IN-PRODUCTION",
  admin: {
    user: Users.slug,
    access: {
      admins: ({ req }) => {
        if (req.user) {
          return req.user.role === "operator";
        }
        return true; // allow access to login page
      },
    },
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || "",
    },
  }),
  editor: lexicalEditor(),
  collections: [Users],
  typescript: {
    outputFile: "src/payload-types.ts",
  },
  cors: [process.env.MECHANICS_APP_URL || "http://localhost:3000"],
  onInit: async (payload) => {
    const existingUsers = await payload.find({
      collection: "users",
      limit: 1,
    });
    if (existingUsers.totalDocs === 0) {
      await seed(payload);
    }
  },
});
```

### Phase 3: Seed Script

**Create `apps/admin/src/seed.ts`:**

```typescript
import type { Payload } from "payload";

export const seed = async (payload: Payload): Promise<void> => {
  payload.logger.info("Seeding database...");

  await payload.create({
    collection: "users",
    data: {
      email: "operator@laadmaar.nl",
      password: "operator123",
      name: "Platform Operator",
      role: "operator",
    },
  });

  await payload.create({
    collection: "users",
    data: {
      email: "mechanic@laadmaar.nl",
      password: "mechanic123",
      name: "Test Monteur",
      role: "mechanic",
    },
  });

  await payload.create({
    collection: "users",
    data: {
      email: "client@laadmaar.nl",
      password: "client123",
      name: "Test Klant",
      role: "client",
    },
  });

  payload.logger.info(
    "Seed complete: created operator, mechanic, and client users",
  );
};
```

**Important note on seeding with access control:** The `payload.create()` local API bypasses access control by default (it uses `overrideAccess: true`), so the seed script can create users even though the `create` access is restricted to operators.

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You're responsible for deploying the right team members with the right context to execute the plan.
- IMPORTANT: You NEVER operate directly on the codebase. You use `Task` and `Task*` tools to deploy team members to the building, validating, testing, deploying, and other tasks.

### Team Members

- Specialist
  - Name: builder-backend
  - Role: Implement the Users collection, access control helpers, seed script, and payload config updates
  - Agent Type: backend-engineer
  - Resume: true

- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

### 1. Create Access Control Helpers

- **Task ID**: create-access-helpers
- **Depends On**: none
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/access/isOperator.ts` with the `isOperator` access function
- Create `apps/admin/src/access/isOperatorOrSelf.ts` with the `isOperatorOrSelf` access function
- Both must use the `Access` type from `payload`

### 2. Update Users Collection

- **Task ID**: update-users-collection
- **Depends On**: create-access-helpers
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Update `apps/admin/src/collections/Users.ts` with:
  - Role options: `operator`, `client`, `mechanic` (replacing `admin`, `monteur`)
  - Default role: `client`
  - Access control using the helper functions
  - Add `name` (text) and `phone` (text) fields
  - Role field update restricted to operators only
  - Admin sidebar hidden for non-operators

### 3. Create Seed Script

- **Task ID**: create-seed-script
- **Depends On**: update-users-collection
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Create `apps/admin/src/seed.ts` with:
  - Function that accepts a Payload instance
  - Creates 3 users: operator (`operator@laadmaar.nl`), mechanic (`mechanic@laadmaar.nl`), client (`client@laadmaar.nl`)
  - All with simple dev passwords
  - Logs progress via `payload.logger`

### 4. Update Payload Config

- **Task ID**: update-payload-config
- **Depends On**: create-seed-script
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Update `apps/admin/src/payload.config.ts` with:
  - `admin.user` pointing to the Users collection slug
  - `admin.access.admins` function that only allows `operator` role into the admin panel
  - `onInit` hook that checks if database is empty and runs seed if so
  - Import the seed function and Users collection

### 5. Build Verification

- **Task ID**: build-verification
- **Depends On**: update-payload-config
- **Assigned To**: builder-backend
- **Agent Type**: backend-engineer
- **Parallel**: false
- Run `npm run build -w @laadmaar/admin` to verify the admin app builds without TypeScript or compilation errors
- Fix any issues found

### 6. Final Validation

- **Task ID**: validate-all
- **Depends On**: build-verification
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify all 4 new/modified files exist and have correct content
- Verify role options are exactly `operator`, `client`, `mechanic`
- Verify `isOperator` and `isOperatorOrSelf` access functions are correctly typed
- Verify admin panel access is restricted to operators in `payload.config.ts`
- Verify seed script creates exactly 3 users with correct roles
- Verify the `onInit` hook only seeds when database is empty
- Run `npm run build -w @laadmaar/admin` to confirm clean build
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

1. Users collection has three roles: `operator`, `client`, `mechanic`
2. Only `operator` users can access the Payload admin panel
3. `client` and `mechanic` users can authenticate via the REST API (`POST /api/users/login`)
4. Collection-level access control restricts CRUD based on role
5. Only operators can change user roles
6. Seed script creates one user per role on first init when DB is empty
7. The admin app builds without errors (`npm run build -w @laadmaar/admin`)

## Validation Commands

Execute these commands to validate the task is complete:

- `npm run build -w @laadmaar/admin` - Verify the admin app builds without errors
- `cat apps/admin/src/collections/Users.ts` - Verify Users collection has correct roles and access control
- `cat apps/admin/src/access/isOperator.ts` - Verify operator access helper exists
- `cat apps/admin/src/access/isOperatorOrSelf.ts` - Verify operator-or-self access helper exists
- `cat apps/admin/src/seed.ts` - Verify seed script creates 3 users
- `cat apps/admin/src/payload.config.ts` - Verify admin access restriction and onInit hook

## Notes

- The `payload.create()` local API bypasses access control by default (`overrideAccess: true`), so the seed script works without an authenticated user context.
- The `admin.access.admins` function must return `true` when no user is present (unauthenticated) to allow access to the login page itself. After login, it checks the role.
- Existing migrations may need to be regenerated after changing the Users collection schema. The builder should check if a migration is needed.
- Seed passwords are for development only. The operator should change them in production.
- The guide at https://payloadcms.com/posts/guides/setting-up-auth-and-role-based-access-control-in-nextjs-payload was used as reference for the access control pattern.
