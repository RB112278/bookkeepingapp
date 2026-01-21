# Research: Automated Expense Tracking Application

**Feature**: 001-expense-tracking-app
**Date**: 2026-01-20

## Technology Decisions

### 1. Frontend Framework: Next.js 14+ with App Router

**Decision**: Use Next.js 14+ with App Router and React Server Components

**Rationale**:
- App Router provides better server-side rendering for SEO and initial load performance
- Server Components reduce client-side JavaScript bundle size
- Built-in file-based routing simplifies navigation structure
- Native support for Supabase SSR authentication patterns

**Alternatives Considered**:
- Vite + React: Faster dev builds but lacks SSR without additional setup
- Remix: Strong forms/data loading but smaller ecosystem than Next.js

### 2. Backend: Supabase Platform

**Decision**: Use Supabase for Auth, PostgreSQL, Storage, and Edge Functions

**Rationale**:
- Integrated auth with email/password and magic links out of the box
- Row-Level Security (RLS) provides defense-in-depth for multi-tenant data isolation
- Storage with RLS policies ensures users can only access their own files
- Edge Functions (Deno) enable server-side AI processing without managing infrastructure
- Real-time subscriptions for processing status updates

**Key Patterns**:

1. **Authentication**: Use `@supabase/ssr` package with separate browser/server clients
   - Middleware handles token refresh on every request
   - Use `supabase.auth.getUser()` (not `getSession()`) for server-side verification

2. **Storage Organization**:
   ```
   receipts/{user_id}/{year}/{month}/{filename}
   statements/{user_id}/{year}/{month}/{filename}
   ```

3. **RLS Performance**: Wrap auth functions in SELECT for 99% performance gain
   ```sql
   USING (user_id = (SELECT auth.uid()))
   ```

**Alternatives Considered**:
- Firebase: Good but PostgreSQL's relational model better fits financial data
- AWS Amplify: More complex setup, overkill for this scope

### 3. AI Processing: Google Gemini 2.5 Flash

**Decision**: Use Gemini 2.5 Flash API for document extraction (note: Gemini 2.0 Flash retires March 3, 2026)

**Rationale**:
- Multimodal support for images, PDFs, and text in single API
- Structured output with JSON Schema ensures type-safe extraction
- Up to 50MB per document, 1000 pages maximum
- Cost-effective: batch API offers 50% reduction for async processing

**Key Patterns**:

1. **Rate Limiting**: Implement exponential backoff with jitter
   - Free tier: 5-15 RPM
   - Tier 1 (paid): 150-300 RPM
   - Use request batching (up to 20 documents per request) to reduce RPM consumption

2. **Document Processing**:
   - Use Files API for PDFs (48-hour cache, reusable file URI)
   - Inline data for small images (<100MB)
   - Optimal image resolution: 768x768 to 3072x3072 pixels

3. **Structured Output Schema**:
   ```json
   {
     "vendor": "string",
     "date": "YYYY-MM-DD",
     "subtotal": "number",
     "tax": { "amount": "number", "rate": "number", "type": "GST|HST|PST" },
     "total": "number",
     "paymentMethod": "string",
     "confidence": { "overall": "0-1", "fieldScores": {} }
   }
   ```

**Alternatives Considered**:
- OpenAI GPT-4 Vision: Higher cost, no native structured output
- Azure Document Intelligence: Good but adds another vendor dependency

### 4. UI Components: shadcn/ui

**Decision**: Use shadcn/ui component library with Tailwind CSS

**Rationale**:
- Copy-paste components give full control over styling and behavior
- Built on Radix UI primitives for accessibility
- Consistent design system aligns with Constitution Principle III (UX Consistency)
- Components needed are available: Table, Form, Dialog, Card, Progress, Tabs, Sidebar

**Key Components for Bookkeeping App**:
- `table` - Receipts and transactions list with sorting/filtering
- `form` + `input` - Editable extraction fields
- `dialog` - Confirmation modals (delete, manual match)
- `card` - Receipt/transaction detail views
- `progress` + `spinner` - Processing status indicators
- `sonner` - Toast notifications for async operations
- `sidebar` - Navigation between Receipts, Statements, Reconciliation
- `badge` - Match status indicators (green/yellow)
- `tabs` - Switch between views on reconciliation page

### 5. Testing: Playwright + Vitest

**Decision**: Use Playwright for E2E testing and Vitest for unit/integration tests

**Rationale**:
- Playwright provides cross-browser E2E testing with excellent debugging tools
- Vitest is faster than Jest for Vite/Next.js projects
- Both integrate well with TypeScript
- Aligns with Constitution Principle II (Testing Standards)

**Testing Strategy**:
- Unit tests: Business logic (matching algorithm, CSV parsing, validation)
- Integration tests: Supabase client operations, Edge Function handlers
- E2E tests: User workflows (upload receipt, view extraction, reconcile)
- Contract tests: API endpoint shapes via Playwright API testing

### 6. Deployment: Vercel

**Decision**: Deploy to Vercel with Supabase backend

**Rationale**:
- Native Next.js support with zero configuration
- Edge Functions for Supabase integration
- Built-in preview deployments for feature branches
- Global CDN for static assets

**Environment Configuration**:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY (server-side only)
GOOGLE_GEMINI_API_KEY (Edge Functions only)
```

## Architecture Decisions

### Event-Driven Processing Flow

```
User uploads file
       ↓
File stored in Supabase Storage
       ↓
Receipt/Transaction record created (status: pending)
       ↓
Edge Function triggered (via database webhook or direct call)
       ↓
Gemini API extracts data with structured output
       ↓
Database updated with extracted fields (status: processed/failed)
       ↓
Real-time subscription notifies UI of completion
       ↓
Matching job runs (if both receipts and transactions exist)
```

### Database Design Decisions

1. **Separate receipts and bank_transactions tables**: One-to-one matching relationship via foreign keys in both directions for query flexibility

2. **Status enum**: `pending | processed | failed` - simple state machine for processing workflow

3. **Confidence scores**: Stored as decimal (0.0-1.0) for both AI extraction and matching algorithm

4. **Soft deletes not used**: Financial app requires audit trail but user can fully delete their own data (GDPR compliance)

### Security Decisions

1. **RLS on all tables**: Defense-in-depth ensures data isolation even if application code has bugs

2. **Storage policies by folder path**: User ID in path enables simple RLS policies

3. **Service role key isolation**: Only used in Edge Functions, never exposed to client

4. **JWT verification**: Always use `getUser()` on server, never trust client-provided session

## Open Questions Resolved

| Question | Resolution |
|----------|------------|
| Which Gemini model version? | Gemini 2.5 Flash (2.0 retires March 2026) |
| How to handle rate limits? | Exponential backoff + request batching |
| Real-time updates pattern? | Supabase Realtime broadcast channels |
| File upload size limits? | 50MB max (Gemini limit), validate client-side |
| Multi-page PDF handling? | Files API upload, single extraction request |
