# EventHub — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, clean SOLID architecture, a file-backed **SQLite** database (`node:sqlite`), a **Node.js / TypeScript / Express** RESTful API with JWT authentication, and a responsive **React + Tailwind CSS** Single-Page Application (SPA).

---

## Features & Business Rules

### Backend REST API (`backend/`)
- **Authentication & Role-Based Access Control (JWT + bcryptjs):**
  - `POST /api/auth/register` — Registers a standard user (`role: 'user'`) and returns a signed JWT.
  - `POST /api/auth/login` — Authenticates users and admins (`admin@eventhub.com` / `Admin@123` seeded automatically on startup).
  - `GET /api/auth/me` — Returns the authenticated user's profile.
- **Protected Events Endpoints (`/api/events`):**
  - `GET /api/events` — Lists all upcoming events (`dateTime > now`) ordered chronologically.
  - `GET /api/events/search` — Filters upcoming events by `name`, `venue`, `category`, date range (`startDate`, `endDate`), or price range (`minPrice`, `maxPrice`).
  - `POST /api/events` *(Admin only)* — Creates a new event with unique `eventCode` enforcement (`409 Conflict` on duplicates).
  - `PUT /api/events/:id` *(Admin only)* — Updates event details while preserving unique `eventCode`.
  - `DELETE /api/events/:id` *(Admin only)* — Deletes an event.
- **Protected Bookings & Seat Management Endpoints:**
  - `POST /api/events/:id/book` — Atomically books `tickets` inside a SQLite `IMMEDIATE` transaction:
    - Enforces whole number `>= 1` and `<= seatsAvailable` without mutating seats on invalid input.
    - Rejects booking for past events (`dateTime <= now`).
    - Records `totalPrice = ticketPrice * tickets` at booking time, `bookedAt`, and `status: 'confirmed'`.
  - `POST /api/events/:id/add-seats` *(Admin only)* — Atomically adds whole seats (`>= 1`) to an event.
  - `GET /api/bookings/me` — Returns the logged-in user's bookings enriched with event details.
  - `POST /api/bookings/:id/cancel` — Atomically cancels a booking:
    - Restricted strictly to the user who created the booking (`403 Forbidden` otherwise).
    - Allowed only before the event starts (`eventDateTime > now`).
    - Rejects duplicate cancellation and returns cancelled tickets to `seatsAvailable`.

### Frontend SPA (`frontend/`)
- **Sign In & Registration** with inline validation and a quick-fill helper for demo admin credentials.
- **Upcoming Events Dashboard** with search & multi-filter controls (name, venue, category, price range, date range).
- **Interactive Booking Modal** with quantity stepper, live total price calculation, and disabled `Sold Out` / `Started` buttons when unavailable.
- **My Bookings Page** showing confirmed/cancelled status badges, historical price paid, and `Cancel Booking` actions for eligible upcoming bookings.
- **Admin Console** (visible only to `admin` users) for creating, editing, deleting events, and allocating extra seats (`+Seats`).

---

## Architecture & SOLID Design

```text
backend/
├── src/
│   ├── config/          # SQLite schema initialization, env config, sample event seeding
│   ├── controllers/     # Thin HTTP request/response mapping
│   ├── middlewares/     # JWT authentication, admin authorization, centralized error handler
│   ├── repositories/    # Repository interfaces & SQLite implementations (DIP)
│   ├── routes/          # Express route definitions
│   ├── services/        # Business rules & atomic transaction orchestration
│   ├── types/           # Domain models & AppError
│   ├── utils/           # Transaction runner & shared validation helpers
│   ├── app.ts           # Express app factory with dependency injection
│   └── server.ts        # Production/dev server entrypoint
└── tests/               # Red-Green-Refactor TDD test suites (Supertest + file-backed SQLite)
```

---

## Local Setup & Running

### Prerequisites
- **Node.js `>= 22.5` (tested on `v24.19.0`)** — uses the built-in `node:sqlite` module (`DatabaseSync`) with zero native build dependencies.
- **npm** (`>= 10`).

### 1. Start the Backend API
```bash
cd backend
npm install
npm run dev
```
The API server starts at `http://localhost:5000` and creates `backend/data/events.db` with:
- Seeded Admin Account: **`admin@eventhub.com`** / **`Admin@123`**
- 6 sample upcoming events across `concert`, `conference`, `sports`, and `theatre` (including one sold-out event for UI verification).

### 2. Start the Frontend SPA
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

### 3. Run Tests
```bash
# Backend unit & integration tests with coverage
cd backend
npm run test:coverage

# Frontend component tests & production build check
cd ../frontend
npm test
npm run build
```
See [TEST_REPORT.md](TEST_REPORT.md) for the full test results and coverage summary.

---

## Screenshots

### 1. Authentication (Sign In / Create Account)
![Authentication Page](docs/screenshots/01-auth-page.png)

### 2. Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Book Tickets Modal
![Book Tickets Modal](docs/screenshots/03-book-tickets-modal.png)

### 4. My Bookings & Cancellation
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Console (Event & Seat Management)
![Admin Console](docs/screenshots/05-admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Gemini)** — Used as an AI coding pair-programmer across architecture planning, TDD test authoring, backend/frontend implementation, and verification.

### How I Used AI
1. **Architecture & Schema Design:** Collaborated with Antigravity to structure the Express backend around SOLID principles (Repository interfaces, Service layer business rules, Controller/Route separation, and `createApp(db)` dependency injection) and a normalized SQLite schema (`users`, `events`, `bookings`).
2. **TDD Red-Green-Refactor Workflow:** Prompted the assistant to write failing Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) first, verify the RED failures, implement the minimal passing services/repositories (GREEN), and extract shared validation/ID-parsing utilities (REFACTOR) across dedicated Git commits.
3. **Frontend Implementation & Testing:** Used AI to scaffold the React + TypeScript + Tailwind CSS components (`AuthPage`, `EventsDashboard`, `EventCard`, `BookTicketModal`, `MyBookingsPage`, `AdminConsole`) and Vitest + React Testing Library component tests.
4. **End-to-End Verification:** Used AI-driven automated browser scripts against the live dev servers to verify real booking/cancellation/admin flows and capture the UI screenshots above.

### Reflection on Workflow Impact
Using AI in a strict TDD loop accelerated boilerplate creation (Express wiring, TypeScript DTOs, Tailwind layouts) while keeping every business rule—such as atomic seat reservation, historical `totalPrice` snapshots, unique `eventCode` conflict handling, and owner-only pre-event cancellation—verified by automated tests before trusting the implementation. Unedited AI session logs are preserved in the [`prompts/`](prompts/) directory.
