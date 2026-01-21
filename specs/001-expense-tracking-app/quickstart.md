# Quickstart: Automated Expense Tracking Application

**Feature**: 001-expense-tracking-app
**Date**: 2026-01-20

## Prerequisites

- Node.js 20 LTS or higher
- npm 10+ or pnpm 8+
- Git
- Supabase account (free tier works)
- Google Cloud account with Gemini API access
- Vercel account (for deployment)

## 1. Project Setup

### Clone and Install

```bash
# Clone the repository
git clone https://github.com/RB112278/bookkeepingapp.git
cd bookkeepingapp/BookKeepingApp

# Install dependencies
npm install
```

### Initialize Next.js Project (if starting fresh)

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

### Install Core Dependencies

```bash
# Supabase client
npm install @supabase/supabase-js @supabase/ssr

# Google Gemini AI
npm install @google/generative-ai

# shadcn/ui setup
npx shadcn@latest init

# Install required shadcn components
npx shadcn@latest add button card dialog form input label table tabs badge progress spinner sonner sidebar select checkbox

# Form handling
npm install react-hook-form @hookform/resolvers zod

# Date utilities
npm install date-fns

# File handling
npm install react-dropzone
```

### Install Dev Dependencies

```bash
# Testing
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
npm install -D playwright @playwright/test

# Code quality
npm install -D eslint-config-next prettier prettier-plugin-tailwindcss
```

## 2. Supabase Setup

### Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your project URL and anon key from Settings > API

### Run Database Migrations

```bash
# Install Supabase CLI
npm install -D supabase

# Initialize Supabase locally
npx supabase init

# Link to your project
npx supabase link --project-ref YOUR_PROJECT_REF

# Create migrations (copy from data-model.md)
npx supabase migration new create_receipts_table
npx supabase migration new create_bank_transactions_table
npx supabase migration new create_storage_buckets

# Push migrations to remote
npx supabase db push
```

### Create Storage Buckets

In Supabase Dashboard > Storage:
1. Create bucket `receipts` (private)
2. Create bucket `statements` (private)
3. Add RLS policies from data-model.md

### Generate TypeScript Types

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

## 3. Environment Configuration

Create `.env.local` from template:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
# Supabase (Public - exposed to browser)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Supabase (Private - server-side only)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Google Gemini (Private - Edge Functions only)
GOOGLE_GEMINI_API_KEY=your-gemini-api-key

# App URL (for auth redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 4. Supabase Client Setup

### Browser Client (`src/lib/supabase/client.ts`)

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

### Server Client (`src/lib/supabase/server.ts`)

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component
          }
        },
      },
    }
  );
}
```

### Middleware (`src/middleware.ts`)

```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const { data: { user } } = await supabase.auth.getUser();

  // Protect dashboard routes
  if (!user && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

## 5. Google Gemini Setup

### Get API Key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Create API key
3. Add to `.env.local` as `GOOGLE_GEMINI_API_KEY`

### Edge Function Setup

```bash
# Create Edge Functions
npx supabase functions new process-receipt
npx supabase functions new process-statement
npx supabase functions new csv-mapper
npx supabase functions new match-transactions
```

### Set Edge Function Secrets

```bash
npx supabase secrets set GOOGLE_GEMINI_API_KEY=your-key
```

## 6. Development

### Start Development Server

```bash
npm run dev
```

App runs at `http://localhost:3000`

### Start Supabase Local (optional)

```bash
npx supabase start
```

### Run Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Watch mode
npm run test:watch
```

### Type Check

```bash
npm run type-check
```

### Lint

```bash
npm run lint
npm run lint:fix
```

## 7. Deployment

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
```

### Deploy Edge Functions

```bash
npx supabase functions deploy process-receipt
npx supabase functions deploy process-statement
npx supabase functions deploy csv-mapper
npx supabase functions deploy match-transactions
```

## 8. Verification Checklist

After setup, verify:

- [ ] `npm run dev` starts without errors
- [ ] Can access http://localhost:3000
- [ ] Can sign up new account
- [ ] Can sign in with created account
- [ ] Supabase dashboard shows user in auth.users
- [ ] Storage buckets exist (receipts, statements)
- [ ] Database tables exist (receipts, bank_transactions)
- [ ] RLS policies are active on all tables
- [ ] Edge Functions deploy successfully
- [ ] Gemini API key works (test extraction)

## Common Issues

### "Invalid API Key" from Supabase

- Check `NEXT_PUBLIC_SUPABASE_URL` format (should be `https://xxx.supabase.co`)
- Verify anon key is correct (not service role key)

### Auth Redirect Loops

- Ensure middleware is correctly configured
- Check `NEXT_PUBLIC_APP_URL` matches your dev URL

### RLS Blocking Queries

- Verify user is authenticated before queries
- Check RLS policies allow the operation
- Use service role key in Edge Functions for admin operations

### Gemini Rate Limits

- Start with free tier limits (5-15 RPM)
- Implement exponential backoff retry logic
- Consider batching requests

## Project Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "lint:fix": "next lint --fix",
    "type-check": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "db:gen-types": "supabase gen types typescript --linked > src/types/database.ts",
    "db:push": "supabase db push",
    "db:reset": "supabase db reset"
  }
}
```
