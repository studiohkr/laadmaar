# Plan: Leads Collection Status Tabs

## Task Description

Add status-based tabs to the Leads collection list view in the Payload CMS admin panel. When an operator views the Leads collection, they should see tabs (e.g., "Alle", "Nieuw", "Gecontacteerd", etc.) that filter the list by the `state` field. This uses Payload CMS 3's `beforeListTable` component slot -- the simplest built-in mechanism for adding UI above the list table.

## Objective

Operators can quickly filter leads by status using tabs rendered above the list table in the admin UI, without needing to manually configure column filters.

## Solution Approach

Payload CMS 3 supports injecting custom React components before the list table via the `admin.components.beforeListTable` array on a collection config. We'll create a single client component that:

1. Reads the current `state` filter from URL search params
2. Renders a row of tab buttons (one per status + an "Alle" tab for no filter)
3. On click, updates the URL search params to `?where[state][equals]=<value>` which Payload's list view natively understands
4. Resets pagination to page 1 when switching tabs

This requires **one new file** and **one config change** -- no custom list views, no server components, no API changes.

## Relevant Files

- `apps/admin/src/collections/Leads.ts` -- Add `beforeListTable` component reference to admin config
- `apps/admin/src/payload.config.ts` -- No changes needed (importMap auto-resolves)

### New Files

- `apps/admin/src/components/LeadsStatusTabs.tsx` -- Client component rendering the status filter tabs

## Implementation Details

### LeadsStatusTabs Component

```tsx
"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import React from "react";

const statuses = [
  { label: "Alle", value: "" },
  { label: "Nieuw", value: "new" },
  { label: "Gecontacteerd", value: "contacted" },
  { label: "Gekwalificeerd", value: "qualified" },
  { label: "Gekoppeld", value: "matched" },
  { label: "Ingepland", value: "scheduled" },
  { label: "Geinstalleerd", value: "installed" },
  { label: "Afgerond", value: "closed_won" },
  { label: "Verloren", value: "closed_lost" },
];

export const LeadsStatusTabs: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentState = searchParams.get("where[state][equals]") || "";

  const handleClick = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("where[state][equals]", value);
    } else {
      params.delete("where[state][equals]");
    }
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "0.5rem",
        padding: "1rem 0",
        flexWrap: "wrap",
      }}
    >
      {statuses.map(({ label, value }) => (
        <button
          key={value}
          onClick={() => handleClick(value)}
          type="button"
          style={{
            padding: "0.4rem 0.8rem",
            borderRadius: "4px",
            border: "1px solid var(--theme-elevation-150)",
            background:
              currentState === value
                ? "var(--theme-elevation-100)"
                : "transparent",
            fontWeight: currentState === value ? 600 : 400,
            cursor: "pointer",
            fontSize: "0.85rem",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
};
```

### Leads Collection Config Change

Add `beforeListTable` to the admin config:

```ts
admin: {
  useAsTitle: 'name',
  defaultColumns: ['name', 'email', 'city', 'deadline', 'state'],
  group: 'Leads',
  components: {
    beforeListTable: ['src/components/LeadsStatusTabs'],
  },
},
```

Payload CMS 3 resolves component paths relative to the `importMap.baseDir` (which is `src/` in this project via `path.resolve(dirname)`). The path `src/components/LeadsStatusTabs` points to the default export or named export from that file.

## Team Orchestration

- You operate as the team lead and orchestrate the team to execute the plan.
- You NEVER operate directly on the codebase. Use `Task` tools to deploy team members.

### Team Members

- Specialist
  - Name: builder-admin-ui
  - Role: Create the LeadsStatusTabs component and update the Leads collection config
  - Agent Type: frontend-specialist
  - Resume: true

- Quality Engineer (Validator)
  - Name: validator
  - Role: Validate completed work against acceptance criteria (read-only inspection mode)
  - Agent Type: quality-engineer
  - Resume: false

## Step by Step Tasks

### 1. Create LeadsStatusTabs Component and Wire It Up

- **Task ID**: build-status-tabs
- **Depends On**: none
- **Assigned To**: builder-admin-ui
- **Agent Type**: frontend-specialist
- **Parallel**: false
- Create `apps/admin/src/components/LeadsStatusTabs.tsx` with the client component as described above
- Update `apps/admin/src/collections/Leads.ts` to add `components.beforeListTable` referencing the new component
- Use inline styles that reference Payload's CSS custom properties (`--theme-elevation-*`) for consistent theming
- Ensure the component is a `'use client'` component since it uses hooks
- Verify the component path format matches Payload CMS 3's import map resolution (string path, not import)

### 2. Validate Implementation

- **Task ID**: validate-all
- **Depends On**: build-status-tabs
- **Assigned To**: validator
- **Agent Type**: quality-engineer
- **Parallel**: false
- Verify `LeadsStatusTabs.tsx` exists and is a valid client component
- Verify `Leads.ts` has the `beforeListTable` config pointing to correct path
- Verify status options in the tabs component match the `state` field options in `Leads.ts`
- Verify URL param format (`where[state][equals]`) matches Payload's query syntax
- Run `npm run build -w @laadmaar/admin` to verify no build errors
- Operate in validation mode: inspect and report only, do not modify files

## Acceptance Criteria

- Tabs render above the leads list table in the admin UI
- Clicking a status tab filters the list to show only leads with that status
- "Alle" tab shows all leads (no filter)
- Active tab is visually distinguished from inactive tabs
- Tabs match the status options defined on the `state` field
- Page resets to 1 when switching tabs
- No build errors

## Validation Commands

- `npm run build -w @laadmaar/admin` -- Verify the admin app builds without errors

## Notes

- Payload CMS 3 uses string-based component paths (not imports) for admin components. The path is resolved via the import map system.
- The `where[state][equals]` URL param format is Payload's standard query syntax used internally by the list view.
- Inline styles using Payload's CSS custom properties ensure the tabs look consistent across light/dark themes.
- If the team encounters import map issues with the component path, try `@/components/LeadsStatusTabs` or check `importMap.baseDir` in `payload.config.ts`.
