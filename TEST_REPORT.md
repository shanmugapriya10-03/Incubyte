# Test Report — EventHub Event Ticket Booking System

Generated from observed runs after the final code edit.

## Summary

| Suite | Framework | Test Files | Total Tests | Passed | Failed |
| --- | --- | --- | --- | --- | --- |
| Backend API & Business Rules | Vitest + Supertest + SQLite | 4 | 34 | 34 | 0 |
| Frontend React Components | Vitest + React Testing Library | 1 | 7 | 7 | 0 |
| **Total** | | **5** | **41** | **41** | **0** |

---

## Backend Test & Coverage Output (`npm run test:coverage`)

```text
> event-booking-backend@1.0.0 test:coverage
> vitest run --coverage

 RUN  v2.1.9 C:/Users/ELCOT/Downloads/Incubyte (Event)/backend
      Coverage enabled with v8

 ✓ tests/edge-cases.test.ts (3 tests) 990ms
   ✓ Health, Seeding & Edge Cases > responds with status ok on GET /api/health 384ms
   ✓ Health, Seeding & Edge Cases > seeds sample events idempotently only when events table is empty 312ms
   ✓ Health, Seeding & Edge Cases > returns 400 for invalid IDs and 404 for non-existent resources 312ms
 ✓ tests/auth.test.ts (10 tests) 2944ms
 ✓ tests/events.test.ts (10 tests) 4171ms
 ✓ tests/bookings.test.ts (11 tests) 5788ms

 Test Files  4 passed (4)
      Tests  34 passed (34)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   90.08 |    79.43 |   98.64 |   90.08 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |   98.29 |     87.5 |     100 |   98.29 |                   
  database.ts      |    93.1 |    66.66 |     100 |    93.1 | 19-20             
  env.ts           |     100 |      100 |     100 |     100 |                   
  seed.ts          |     100 |      100 |     100 |     100 |                   
 src/controllers   |   93.22 |     72.5 |     100 |   93.22 |                   
  ...controller.ts |   92.59 |       75 |     100 |   92.59 | 31-32             
  ...controller.ts |   94.87 |     90.9 |     100 |   94.87 | 34-35             
  ...controller.ts |    92.3 |    58.82 |     100 |    92.3 | 15-16,29-30       
 src/middlewares   |   72.72 |    71.42 |     100 |   72.72 |                   
  ...middleware.ts |   80.64 |    81.81 |     100 |   80.64 | 18-20,36-38       
  ...middleware.ts |   53.84 |    33.33 |     100 |   53.84 | 11-17             
 src/repositories  |   86.98 |    76.36 |   95.45 |   86.98 |                   
  ...repository.ts |   93.75 |    81.81 |     100 |   93.75 | 102-103,113-114   
  ...repository.ts |   82.73 |    74.28 |    90.9 |   82.73 | ...28-229,242-243 
  ...repository.ts |   94.59 |    77.77 |     100 |   94.59 | 55-56             
 src/routes        |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  ...ing.routes.ts |     100 |      100 |     100 |     100 |                   
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
 src/services      |   89.24 |    82.52 |     100 |   89.24 |                   
  auth.service.ts  |   97.33 |    90.32 |     100 |   97.33 | 93-94             
  ...ng.service.ts |   89.13 |    83.87 |     100 |   89.13 | ...06-107,115-116 
  event.service.ts |   83.92 |     75.6 |     100 |   83.92 | ...49-150,154-155 
 src/utils         |   89.09 |     82.6 |     100 |   89.09 |                   
  transaction.ts   |     100 |      100 |     100 |     100 |                   
  validation.ts    |   85.71 |       80 |     100 |   85.71 | 14-15,21-22,32-33 
-------------------|---------|----------|---------|---------|-------------------
```

---

## Frontend Test & Build Output (`npm test` & `npm run build`)

```text
> event-booking-frontend@1.0.0 test
> vitest run

 RUN  v2.1.9 C:/Users/ELCOT/Downloads/Incubyte (Event)/frontend

 ✓ src/components/__tests__/AppComponents.test.tsx (7 tests) 651ms

 Test Files  1 passed (1)
      Tests  7 passed (7)

> event-booking-frontend@1.0.0 build
> tsc -b && vite build

✓ 1586 modules transformed.
dist/index.html                   0.77 kB │ gzip:  0.49 kB
dist/assets/index-jmVK-xjI.css   22.67 kB │ gzip:  4.71 kB
dist/assets/index-BZ3w8umH.js   196.43 kB │ gzip: 57.03 kB
✓ built in 3.43s
```

---

## Live End-to-End Verification

- **Headless Edge UI Walkthrough:** Verified registration, upcoming events dashboard, ticket booking modal (`+1` ticket increment, confirm booking), My Bookings listing, booking cancellation, sign out, and Admin login + Admin Console rendering with `0` console or page errors.
- **Full-Stack HTTP Flow (via Vite proxy `/api` → Express `localhost:5000` → SQLite):** Verified `/api/health`, user registration, 6 seeded upcoming events, booking 2 tickets (seats `140` → `138`, `totalPrice: 158`), and cancellation (`status: cancelled`, seats restored to `140`).
