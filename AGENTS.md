# BookKeepingApp Development Guidelines

Auto-generated from all feature plans. **Last updated**: 2026-01-20

## Active Technologies

- TypeScript 5.x, Node.js 20 LTS + Next.js 14+ (App Router), React 18, @supabase/ssr, @google/generative-ai, shadcn/ui, Tailwind CSS (001-expense-tracking-app)
- Supabase PostgreSQL + Supabase Storage (001-expense-tracking-app)
- Playwright (E2E), Vitest (unit/integration) (001-expense-tracking-app)

## Project Structure

```text
BookKeepingApp/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/               # Auth route group (login, signup, reset-password)
│   │   ├── (dashboard)/          # Protected route group (receipts, statements, reconciliation)
│   │   ├── api/                  # API routes
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                   # shadcn/ui components
│   │   ├── receipts/             # Receipt-specific components
│   │   ├── transactions/         # Transaction-specific components
│   │   ├── reconciliation/       # Reconciliation-specific components
│   │   └── shared/               # Shared components
│   ├── lib/
│   │   ├── supabase/             # Supabase client (browser, server, middleware)
│   │   ├── gemini/               # Gemini AI client and schemas
│   │   └── utils/                # Utilities (matching, csv-parser, validation)
│   ├── hooks/                    # Custom React hooks
│   ├── types/                    # TypeScript types
│   └── styles/                   # Global styles
├── supabase/
│   ├── migrations/               # Database migrations
│   └── functions/                # Edge Functions (process-receipt, process-statement, csv-mapper, match-transactions)
├── tests/
│   ├── e2e/                      # Playwright E2E tests
│   ├── integration/              # Integration tests
│   └── unit/                     # Unit tests
└── public/                       # Static assets
```

## Commands

```bash
# Development
npm run dev                    # Start Next.js dev server
npm run build                  # Build for production
npm run lint                   # Run ESLint
npm run type-check             # TypeScript check

# Testing
npm run test                   # Run Vitest unit tests
npm run test:watch             # Vitest watch mode
npm run test:e2e               # Run Playwright E2E tests
npm run test:e2e:ui            # Playwright with UI

# Supabase
npm run db:gen-types           # Generate TypeScript types from Supabase
npm run db:push                # Push migrations to remote
npm run db:reset               # Reset local database
npx supabase functions deploy  # Deploy Edge Functions
```

## Code Style

### TypeScript/Next.js

- Use strict TypeScript (no `any` types)
- Prefer Server Components by default, use 'use client' only when needed
- Use Zod for runtime validation
- Use React Hook Form for form handling
- Follow Airbnb style guide with Next.js adjustments
- Prefer named exports over default exports
- Use absolute imports with `@/` prefix

### Component Patterns

- Use shadcn/ui components from `@/components/ui`
- Colocate component-specific files (styles, tests, types)
- Use composition over inheritance
- Keep components small and focused

### Error Handling

- Use try-catch with user-friendly error messages
- Implement error boundaries for component trees
- Log errors with appropriate context
- Never show raw errors to users

## Recent Changes

- 001-expense-tracking-app: Added TypeScript 5.x + Next.js 14+ with Supabase backend and Gemini AI integration

## Feature Specs

Active feature specifications can be found in:
- `specs/001-expense-tracking-app/` - Automated Expense Tracking Application

## Constitution

This project follows the BookKeepingApp Constitution v1.0.0. Key principles:
1. **Code Quality**: Type safety, modularity, explicit error handling
2. **Testing Standards**: Unit, integration, contract, and E2E tests required
3. **UX Consistency**: shadcn/ui design system, 300ms feedback threshold
4. **Performance**: 100ms UI response, 2s data operations

See `/memory/constitution.md` for full details.

<!-- MANUAL ADDITIONS START -->
<!-- Add any manual customizations below this line -->
<!-- MANUAL ADDITIONS END -->

## Be Proactive & Take Initiative
- **Be Proactive & Take Initiative:** Do not wait to be asked for obvious next steps. When you finish a task, hit a gap, or spot a better path, take safe, reversible action right away—or clearly recommend the concrete next step with a ready-to-run option instead of stopping passively. Keep momentum without ever taking destructive, external, or money-spending actions unapproved.
- **Automate the product by default:** Never leave users doing manual work the software can do on the first pass — auto-match obvious items, pre-select high-confidence suggestions with a quick review badge, and wire API/background follow-ups instead of manual dropdowns or hand-off tasks. Leave only genuinely ambiguous or risky cases for a human.
- **Automate your own work by default:** Do safe, reversible steps yourself instead of asking questions you can answer from local files, tools, or settings; ask only before irreversible, destructive, outbound, or paid actions.
- **Look for keys before asking:** Check this project's `.env`, environment variables, and other local project `.env` files by variable name (never printing values) before asking Ramon for a key — including checking other local copies if one stored key gets refused.

## Keep Moving: No Stalling on Housekeeping
- Look it up before you ask. Before asking Ramon or anyone for information or confirmation, search what already exists: the repo and related repos (including teammates' repos such as Jacobo's), docs, notes, the database, GitHub issues/PRs and past reports. Ask only if it truly isn't there, and say where you looked. Example: don't ask Ramon to confirm insurance markets and contacts with Brian and Jacobo when Jacobo's repo already lists them.
- Never stop to ask about housekeeping or cleanup, such as canceling leftover test orders or acting on an order Ramon didn't name. Leave leftovers exactly as they are and list them under "Still open:" for Ramon.
- A question is not a reason to stop. If a step is blocked (a connector refuses, a permission is missing, an order can't be changed), take the faster path that still reaches the goal, for example a NEW TEST-marked order with customer notifications off, and keep going.
- Divert without abandoning the goal: find alternate paths around the obstacle and keep working toward the original outcome. Exhaust every alternate route (at least 3, per "Exhaust the Options") before reporting a blocker, and list them.
- Stop and ask only for the existing hard limits: spending money beyond what was approved, real customers or customer messages, production database changes, or someone else's PR.

## Startup Check: Map and Design First
- At the start of every session, check for a project map (ARCHITECTURE.md or MAP.md) and DESIGN.md. If either is missing, do this before any UI work. Non-UI work can keep going meanwhile.
  1. **Map first:** write a short MAP.md of what is actually being built (users, screens, data, main flows) from the code and docs. Design follows the map, never leads it.
  2. **Best of three, visual:** make one self-contained `design-picks.html` (no build step, no installs, ready in about a minute) showing three clearly different visual directions as real mockups of the main screen, side by side, with a Pick button on each that copies "Pick A/B/C". Open it right away (`open` on Mac, `start` on Windows) so it pops up for Ramon.
  3. Ramon picks one. Write DESIGN.md from that pick (anything unsure marked PROPOSED), then build from it.
  4. Stylescape offer (always asked, always optional): every time this design check runs, when you open design-picks.html also ask Ramon in one line: 'Want a stylescape and brand deck too? (optional)'. Never wait on the answer; the quick picks and non-UI work keep going. If he says yes: pull brand words, audience and competitors from the repo and RB112278/style-guides/brands/<brand>; build stylescape.html with three directions, each from 2-3 brand words, one long board per direction reading left to right: logo or wordmark idea, palette with hex values, font pair with sample text, 3-4 mood images (CSS/SVG or credited free-license), a layout mockup of the main screens, and one hero frame, with mixed piece sizes and Pick A/B/C buttons, self-contained with no build step; save board frames as PNGs in design/stylescape/ (and in Figma if the Figma tools are available). After his pick, write DESIGN.md from the winning board and a short brand-deck.html (about 8 slides: brand words, logo use, colors, type, imagery do/don't, key screens, voice), and PR both to RB112278/style-guides/brands/<brand> (style guide, then brand deck, then DESIGN.md; nothing locked). If he says no or doesn't answer, continue with the quick picks. Method: The Futur, https://www.youtube.com/watch?v=lGmPCutgI2o
- Also at startup, if the brand has a DESIGN.md but no stylescape or brand deck (in RB112278/style-guides/brands/<brand>/ or the repo's design/ folder), ask first: '<Brand> has no stylescape or brand deck yet. Want me to build them from the locked DESIGN.md? (Say skip to pass.)'
  Ask once and keep working without waiting for an answer. If Ramon says "skip" or "not now", continue the job and don't ask again that session.
  If yes and DESIGN.md exists, build brand-deck.html straight from its locked colors, type and buttons, with no new directions unless Ramon asks, and PR it to style-guides/brands/<brand>. Never invent colors outside the locked palette.

## Design Picks for Every Visual Choice
Whenever a change affects how something looks or feels (layout, colors, fonts, spacing, hover/tooltips, new components, icons, empty states) and DESIGN.md doesn't already settle it, ask before changing the live UI:
1. Make `design-picks.html` (self-contained, no build step, ready in about a minute) showing three clearly different options side by side as real mockups using the current DESIGN.md styles. Make them live: hover, click or Tab to try each one. Label them A, B and C with a one-line name each.
2. Open it right away (`open` on Mac, `start` on Windows). In chat, list A/B/C in one line each, say which you recommend and why, and ask "Want a stylescape and brand deck too? (optional)".
3. Each Pick button saves the choice without Ramon copying anything: it writes `design/last-pick.json` (option, name, date) through a small local save, or falls back to copying "Pick B" to the clipboard. Accept a pick from the file, from chat, or from a click.
4. As soon as he picks, record it in DESIGN.md right away (the rule, tokens and sizes, a short "Decisions" log line with the date and what was chosen over what), then build it. Never make him paste the choice back.
5. Keep working on non-UI parts while waiting. Skip the picks only for pure bug fixes that match DESIGN.md exactly.

**Clickable mock (option):** For any UI work, offer a clickable mock alongside Design Picks: root `mock.html`, opening with no install or server, running the real screens with made-up data only, with `open-mock.command` / `open-mock.bat` launchers.
Include Desktop (full 1440 layout scaled to fit) and Mobile (phone frame) buttons plus shortcuts to each main screen; refresh it with every screen change and check both modes before saying it's done.
Offer to put it live on Vercel (the project's normal Vercel setup) so anyone with the link can view it and it redeploys on every push for live updates while presenting; fake data only, and turn on Vercel password protection if the project is private.
When a UI change is pushed, ask: 'Want to present the latest version?'; if yes, open the live Vercel link or `mock.html` in presentation mode (full screen, with the Desktop/Mobile toggle) and keep it updating with each later push without restarting.

## Done Means Verified
- For UI work: before calling it done, screenshot each changed screen at 1440px and 390px wide, check fonts, minimum text size and alignment against DESIGN.md, fix any mismatch, and attach the screenshots as proof.
- **Finish and save your work:** Before you end a session or report, check your work (build, tests, live check), then commit and push every edit you made to your branch. Never leave uncommitted edits behind. If it isn't finished, still commit it as "WIP: ..." and push, and list it under "Still open:". End with `git status` clean and name the commit hash you pushed.
- **Fix errors right away:** If any test, build, lint or check shows an error or failure, fix it in this session before you report. Never leave errors sitting under "Still open:". If one was already failing before your change, prove it by running the same check on main, then fix it anyway unless the fix is outside your job, and say exactly why.
- Checkpoint every hour: while working, commit and push a "WIP: checkpoint <what's in progress>" save to your branch at least every hour, only if there are real changes since the last push, and after each real step (a feature working, a test passing). Never wait for the session to end. The last push time is how Ramon sees progress and when work stopped.
