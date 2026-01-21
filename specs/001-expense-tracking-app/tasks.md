# Tasks: Automated Expense Tracking Application

**Input**: Design documents from `specs/001-expense-tracking-app/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: E2E tests included per Constitution Principle II (Testing Standards). Uses Playwright for E2E and Vitest for unit tests.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Next.js App Router**: `src/app/` for routes, `src/components/` for components
- **Supabase Edge Functions**: `supabase/functions/`
- **Tests**: `tests/e2e/`, `tests/unit/`, `tests/integration/`

---

## Phase 1: Setup (Shared Infrastructure) ✅ COMPLETE

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize Next.js 14+ project with TypeScript, Tailwind, ESLint, App Router in BookKeepingApp/
- [x] T002 Install core dependencies (@supabase/supabase-js, @supabase/ssr, @google/generative-ai, react-hook-form, zod, date-fns, react-dropzone) per quickstart.md
- [x] T003 [P] Initialize shadcn/ui and install components (button, card, dialog, form, input, label, table, tabs, badge, progress, spinner, sonner, sidebar, select, checkbox)
- [x] T004 [P] Configure ESLint and Prettier with TypeScript strict mode in .eslintrc.json and .prettierrc
- [x] T005 [P] Create environment configuration template in .env.local.example with Supabase and Gemini keys
- [x] T006 [P] Configure Vitest for unit testing in vitest.config.ts
- [x] T007 [P] Configure Playwright for E2E testing in playwright.config.ts
- [x] T008 Create base project structure: src/app/, src/components/ui/, src/lib/, src/hooks/, src/types/, supabase/migrations/, supabase/functions/, tests/

**Checkpoint**: Project scaffolding complete - ready for foundational infrastructure

---

## Phase 2: Foundational (Blocking Prerequisites) ✅ COMPLETE

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T009 Create Supabase browser client in src/lib/supabase/client.ts using createBrowserClient from @supabase/ssr
- [x] T010 [P] Create Supabase server client in src/lib/supabase/server.ts using createServerClient with cookie handling
- [x] T011 Create Next.js middleware for auth in src/middleware.ts with token refresh and route protection
- [x] T012 Apply database migration 001 for receipts table with RLS policies via Supabase MCP (from data-model.md)
- [x] T013 Apply database migration 002 for bank_transactions table with RLS policies via Supabase MCP (from data-model.md)
- [x] T014 [P] Create storage buckets (receipts, statements) with RLS policies via Supabase MCP
- [x] T015 [P] Generate TypeScript database types in src/types/database.ts using Supabase MCP
- [x] T016 Create shared UI layout with sidebar navigation in src/app/(dashboard)/layout.tsx
- [x] T017 [P] Create landing page in src/app/page.tsx with links to login/signup
- [x] T018 [P] Create error boundary component in src/components/shared/error-boundary.tsx
- [x] T019 [P] Create loading spinner component in src/components/shared/loading.tsx using shadcn spinner

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Account Registration and Authentication (Priority: P1) 🎯 MVP ✅ COMPLETE

**Goal**: Users can create accounts, sign in/out, and reset passwords with secure session management

**Independent Test**: Create account → Sign in → Access dashboard → Sign out → Cannot access protected routes

### E2E Tests for User Story 1

- [x] T020 [P] [US1] E2E test for signup flow in tests/e2e/auth.spec.ts (signup with valid email → confirmation → dashboard access)
- [x] T021 [P] [US1] E2E test for signin flow in tests/e2e/auth.spec.ts (signin with valid credentials → dashboard redirect)
- [x] T022 [P] [US1] E2E test for signout in tests/e2e/auth.spec.ts (signout → cannot access protected pages)
- [x] T023 [P] [US1] E2E test for password reset in tests/e2e/auth.spec.ts (request reset → receive email → set new password)

### Implementation for User Story 1

- [x] T024 [P] [US1] Create signup page in src/app/(auth)/signup/page.tsx with email/password form using react-hook-form + zod
- [x] T025 [P] [US1] Create login page in src/app/(auth)/login/page.tsx with email/password form
- [x] T026 [P] [US1] Create password reset request page in src/app/(auth)/reset-password/page.tsx
- [x] T027 [P] [US1] Create password update page in src/app/(auth)/update-password/page.tsx for post-reset flow
- [x] T028 [US1] Create auth callback route in src/app/(auth)/callback/route.ts for Supabase email confirmation
- [x] T029 [US1] Implement signup server action in src/app/(auth)/signup/actions.ts using Supabase auth.signUp
- [x] T030 [US1] Implement signin server action in src/app/(auth)/login/actions.ts using Supabase auth.signInWithPassword
- [x] T031 [US1] Implement signout server action in src/app/(auth)/signout/actions.ts using Supabase auth.signOut
- [x] T032 [US1] Implement password reset server action in src/app/(auth)/reset-password/actions.ts
- [x] T033 [US1] Create protected dashboard page in src/app/(dashboard)/page.tsx with user info display
- [x] T034 [US1] Add user menu with signout button to dashboard layout sidebar in src/app/(dashboard)/layout.tsx

**Checkpoint**: User Story 1 complete - authentication flows working independently

---

## Phase 4: User Story 2 - Receipt Upload and AI Extraction (Priority: P2)

**Goal**: Users can upload receipt images/PDFs, AI extracts data, users can edit and save

**Independent Test**: Upload receipt → See "Processing" → View extracted fields → Edit field → Save changes

### E2E Tests for User Story 2

- [ ] T035 [P] [US2] E2E test for receipt upload in tests/e2e/receipts.spec.ts (drag-drop file → processing status → extracted data)
- [ ] T036 [P] [US2] E2E test for receipt editing in tests/e2e/receipts.spec.ts (edit vendor → save → verify persistence)
- [ ] T037 [P] [US2] E2E test for failed extraction in tests/e2e/receipts.spec.ts (corrupt file → failed status → retry option)

### Implementation for User Story 2

- [ ] T038 [P] [US2] Create Gemini client with structured output schema in src/lib/gemini/client.ts
- [ ] T039 [P] [US2] Create receipt extraction prompt template in src/lib/gemini/prompts.ts with JSON schema for all fields
- [ ] T040 [P] [US2] Create Zod validation schema for receipt data in src/lib/gemini/schemas.ts
- [ ] T041 [US2] Create file upload utility with Supabase Storage in src/lib/utils/upload.ts (receipts bucket, user/year/month path)
- [ ] T042 [US2] Create process-receipt Edge Function in supabase/functions/process-receipt/index.ts (download file → Gemini extract → update DB)
- [ ] T043 [P] [US2] Create ReceiptUploader component with react-dropzone in src/components/receipts/receipt-uploader.tsx
- [ ] T044 [P] [US2] Create ReceiptCard component for displaying receipt details in src/components/receipts/receipt-card.tsx
- [ ] T045 [P] [US2] Create ReceiptEditForm component with all extracted fields in src/components/receipts/receipt-edit-form.tsx
- [ ] T046 [P] [US2] Create ProcessingStatus component with spinner/progress in src/components/receipts/processing-status.tsx
- [ ] T047 [US2] Create receipts list page in src/app/(dashboard)/receipts/page.tsx with upload area and receipt list
- [ ] T048 [US2] Create receipt detail page in src/app/(dashboard)/receipts/[id]/page.tsx with edit form and file preview
- [ ] T049 [US2] Implement receipt upload server action in src/app/(dashboard)/receipts/actions.ts (upload file → create record → trigger Edge Function)
- [ ] T050 [US2] Implement receipt update server action in src/app/(dashboard)/receipts/actions.ts for saving edits
- [ ] T051 [US2] Add real-time subscription for receipt status updates in src/hooks/use-receipt-status.ts
- [ ] T052 [US2] Implement retry functionality for failed extractions in src/app/(dashboard)/receipts/[id]/actions.ts

**Checkpoint**: User Story 2 complete - receipt upload and AI extraction working independently

---

## Phase 5: User Story 3 - Bank Statement Upload and Transaction Import (Priority: P3)

**Goal**: Users can upload bank statements (PDF/image/CSV), transactions extracted and imported

**Independent Test**: Upload CSV → Column mapping shown → Confirm → Transactions appear in list

### E2E Tests for User Story 3

- [ ] T053 [P] [US3] E2E test for PDF statement upload in tests/e2e/statements.spec.ts (upload PDF → transactions extracted)
- [ ] T054 [P] [US3] E2E test for CSV import with auto-mapping in tests/e2e/statements.spec.ts (upload CSV → auto-map columns → import)
- [ ] T055 [P] [US3] E2E test for CSV manual column mapping in tests/e2e/statements.spec.ts (ambiguous CSV → manual mapping → import)

### Implementation for User Story 3

- [ ] T056 [P] [US3] Create statement extraction prompt in src/lib/gemini/prompts.ts for PDF/image bank statements
- [ ] T057 [P] [US3] Create CSV parser utility with column detection in src/lib/utils/csv-parser.ts
- [ ] T058 [US3] Create csv-mapper Edge Function in supabase/functions/csv-mapper/index.ts (analyze headers → suggest mapping)
- [ ] T059 [US3] Create process-statement Edge Function in supabase/functions/process-statement/index.ts (PDF/image → Gemini extract)
- [ ] T060 [P] [US3] Create StatementUploader component in src/components/transactions/statement-uploader.tsx
- [ ] T061 [P] [US3] Create CSVMappingDialog component in src/components/transactions/csv-mapping-dialog.tsx with column dropdowns
- [ ] T062 [P] [US3] Create TransactionList component in src/components/transactions/transaction-list.tsx with data table
- [ ] T063 [P] [US3] Create TransactionRow component in src/components/transactions/transaction-row.tsx with category badge
- [ ] T064 [US3] Create statements/transactions page in src/app/(dashboard)/statements/page.tsx with upload and transaction list
- [ ] T065 [US3] Implement statement upload server action in src/app/(dashboard)/statements/actions.ts
- [ ] T066 [US3] Implement CSV import server action with mapping in src/app/(dashboard)/statements/actions.ts
- [ ] T067 [US3] Implement transaction notes update action in src/app/(dashboard)/statements/actions.ts
- [ ] T068 [US3] Add category auto-detection logic based on description in src/lib/utils/categorize.ts

**Checkpoint**: User Story 3 complete - bank statement import working independently

---

## Phase 6: User Story 4 - Transaction-Receipt Reconciliation (Priority: P4)

**Goal**: System auto-matches transactions to receipts, users can review and manually adjust

**Independent Test**: With receipts and transactions → View reconciliation → See auto-matches (green) → Unmatch → Manual match

### E2E Tests for User Story 4

- [ ] T069 [P] [US4] E2E test for auto-matching in tests/e2e/reconciliation.spec.ts (matching receipt+transaction → green indicator)
- [ ] T070 [P] [US4] E2E test for manual unmatch in tests/e2e/reconciliation.spec.ts (unmatch → both become yellow)
- [ ] T071 [P] [US4] E2E test for manual match in tests/e2e/reconciliation.spec.ts (select unmatched items → link → green)

### Implementation for User Story 4

- [ ] T072 [US4] Create matching algorithm utility in src/lib/utils/matching.ts with confidence calculation (from data-model.md)
- [ ] T073 [US4] Create match-transactions Edge Function in supabase/functions/match-transactions/index.ts (run matching → update both tables)
- [ ] T074 [P] [US4] Create ReconciliationTable component in src/components/reconciliation/reconciliation-table.tsx with unified view
- [ ] T075 [P] [US4] Create MatchStatusBadge component in src/components/reconciliation/match-status-badge.tsx (green/yellow indicators)
- [ ] T076 [P] [US4] Create ManualMatchDialog component in src/components/reconciliation/manual-match-dialog.tsx
- [ ] T077 [P] [US4] Create MatchSuggestions component in src/components/reconciliation/match-suggestions.tsx for potential matches
- [ ] T078 [US4] Create reconciliation page in src/app/(dashboard)/reconciliation/page.tsx with unified table
- [ ] T079 [US4] Implement run-matching server action in src/app/(dashboard)/reconciliation/actions.ts
- [ ] T080 [US4] Implement manual-match server action in src/app/(dashboard)/reconciliation/actions.ts
- [ ] T081 [US4] Implement unmatch server action in src/app/(dashboard)/reconciliation/actions.ts
- [ ] T082 [US4] Add reconciliation summary stats (matched count, unmatched, total amounts) to page header

**Checkpoint**: User Story 4 complete - reconciliation working independently

---

## Phase 7: User Story 5 - View and Manage Expenses (Priority: P5)

**Goal**: Users can view, filter, and manage all receipts and transactions

**Independent Test**: View receipt list → Filter by date → Click receipt → See details → Delete receipt

### E2E Tests for User Story 5

- [ ] T083 [P] [US5] E2E test for receipt list filtering in tests/e2e/manage.spec.ts (filter by date range → filtered results)
- [ ] T084 [P] [US5] E2E test for receipt deletion in tests/e2e/manage.spec.ts (delete → confirm → removed from list)
- [ ] T085 [P] [US5] E2E test for transaction list filtering in tests/e2e/manage.spec.ts (filter by category → filtered results)

### Implementation for User Story 5

- [ ] T086 [P] [US5] Create DateRangeFilter component in src/components/shared/date-range-filter.tsx with calendar picker
- [ ] T087 [P] [US5] Create VendorFilter component in src/components/shared/vendor-filter.tsx with search/select
- [ ] T088 [P] [US5] Create CategoryFilter component in src/components/shared/category-filter.tsx
- [ ] T089 [P] [US5] Create DeleteConfirmDialog component in src/components/shared/delete-confirm-dialog.tsx
- [ ] T090 [P] [US5] Create ReceiptTable component with sorting in src/components/receipts/receipt-table.tsx
- [ ] T091 [US5] Enhance receipts page with filters in src/app/(dashboard)/receipts/page.tsx
- [ ] T092 [US5] Enhance statements page with filters in src/app/(dashboard)/statements/page.tsx
- [ ] T093 [US5] Implement receipt delete server action in src/app/(dashboard)/receipts/actions.ts (delete record + storage file)
- [ ] T094 [US5] Implement transaction delete server action in src/app/(dashboard)/statements/actions.ts
- [ ] T095 [US5] Add pagination to receipt and transaction lists using Supabase range queries

**Checkpoint**: User Story 5 complete - expense management features working

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T096 [P] Run Supabase security advisors via MCP and fix any RLS issues
- [ ] T097 [P] Run Supabase performance advisors via MCP and add missing indexes
- [ ] T098 Add toast notifications for all async operations using sonner in relevant components
- [ ] T099 [P] Add loading states to all data-fetching pages using React Suspense
- [ ] T100 [P] Create 404 page in src/app/not-found.tsx
- [ ] T101 [P] Create global error page in src/app/error.tsx
- [ ] T102 Implement responsive design for mobile screens in all pages
- [ ] T103 [P] Add keyboard navigation support to tables and dialogs
- [ ] T104 Run all E2E tests and fix any failures
- [ ] T105 Run quickstart.md verification checklist
- [ ] T106 Deploy Edge Functions to Supabase production

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational - MVP target
- **User Stories 2-5 (Phases 4-7)**: All depend on Foundational, can run in parallel after US1
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies on other stories - MVP
- **User Story 2 (P2)**: No dependencies on other stories - can run parallel with US1
- **User Story 3 (P3)**: No dependencies on other stories - can run parallel
- **User Story 4 (P4)**: Requires US2 and US3 data to exist for meaningful testing
- **User Story 5 (P5)**: Can start after US2/US3 have basic data

### Within Each User Story

- E2E tests written first, expected to FAIL before implementation
- Components before pages (UI building blocks)
- Server actions/Edge Functions before UI integration
- Core implementation before polish features

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel (T003-T007)
- Foundational tasks T009-T010, T014-T019 can run in parallel
- E2E tests for each story can be written in parallel
- Components within a story marked [P] can be built in parallel
- User Stories 2 and 3 can be developed in parallel after US1

---

## Parallel Example: User Story 2

```bash
# Launch all E2E tests together (will fail until implementation):
Task: T035 "E2E test for receipt upload"
Task: T036 "E2E test for receipt editing"
Task: T037 "E2E test for failed extraction"

# Launch all components together (different files):
Task: T043 "Create ReceiptUploader component"
Task: T044 "Create ReceiptCard component"
Task: T045 "Create ReceiptEditForm component"
Task: T046 "Create ProcessingStatus component"

# Launch Gemini utilities together:
Task: T038 "Create Gemini client"
Task: T039 "Create receipt extraction prompt"
Task: T040 "Create Zod validation schema"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Authentication)
4. **STOP and VALIDATE**: Test signup/signin/signout flows
5. Deploy MVP if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test auth flows → Deploy (MVP!)
3. Add User Story 2 → Test receipt upload → Deploy
4. Add User Story 3 → Test statement import → Deploy
5. Add User Story 4 → Test reconciliation → Deploy
6. Add User Story 5 → Test management → Deploy
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Auth) - MVP priority
   - Developer B: User Story 2 (Receipts) - can start components
   - Developer C: User Story 3 (Statements) - can start components
3. After US1 complete:
   - Developer A: User Story 4 (Reconciliation)
   - Developer B/C: Continue US2/US3
4. Developer D: User Story 5 (Management) after US2/US3 have data

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- E2E tests written first, expected to fail before implementation
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Use Supabase MCP for database migrations and type generation
- Use shadcn MCP to research component examples when building UI
