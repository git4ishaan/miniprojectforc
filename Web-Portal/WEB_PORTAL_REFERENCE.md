# Web Portal Reference Document

This document provides a detailed technical reference for the specific Frontend and Backend components within the `FOP-2026/Web-Portal` directory that we developed and modified. 

Use this to explain the Next.js and Convex architecture during your presentation.

---

## 🖥️ Frontend (Next.js & React)

The frontend is built with **Next.js 14** (App Router) and uses **Clerk** for authentication. We focused heavily on route protection, dynamic dashboards, and real-time analytics.

### 1. Route Protection & Layouts
*   **`src/middleware.ts`**
    *   **Role**: Edge-level Authentication Shield.
    *   **How it works**: Uses Clerk's `clerkMiddleware` and `createRouteMatcher` to intercept incoming requests. It enforces that any user trying to access URLs starting with `/dashboard` or `/admin` must be logged in. If not, they are redirected to the login page.
*   **`src/app/admin/layout.tsx`**
    *   **Role**: Client-side Authorization (Role-Based Access Control).
    *   **How it works**: Even if a user is logged in, they shouldn't necessarily see the admin dashboard. This component uses `useUser()` to get the current Clerk ID, then fetches the user's role from Convex (`api.users.get`). If the role is not `"admin"`, it kicks the user back to the standard `/dashboard`.
*   **`src/app/layout.tsx`**
    *   **Role**: Root Application Wrapper.
    *   **Modifications**: We wrapped the application in `<ConvexClientProvider>` for database access and `<ClerkProvider>` for Auth. We explicitly **removed** the `DomainGate` component to allow any email address to sign up, not just `@mitwpu.edu.in`.

### 2. User Dashboard & Analytics (`src/components/analytics/`)
We built a suite of charts (using **Recharts**) that dynamically update based on the logged-in user's data.
*   **`TaskVolumeCard.tsx` & `WorkerReliabilityChart.tsx`**
    *   **Role**: Visualizing User Activity.
    *   **How it works**: These components take the user's ID as a prop and use Convex's `useQuery` hook to fetch data in **real-time**. If a new task completes in the background (C Coordinator -> Python Bridge -> Convex), these charts update instantly on the screen without a page refresh.

### 3. Landing Page (`src/app/page.tsx`)
*   **Modifications**: We simplified the landing page for a cleaner UX by removing the unused `StatsBanner` component, focusing the user's attention directly on the call-to-action buttons.

---

## 🗄️ Backend (Convex Database & API)

Convex replaces a traditional Node/Express + Postgres backend. It provides a real-time, reactive database with serverless functions.

### 1. Database Schema (`convex/schema.ts`)
*   **Role**: Defines the structure of our NoSQL tables.
*   **Key Tables**:
    *   `tasks`: The core entity. Tracks `status` (queued, assigned, running, completed, failed), `executionTime`, and file references (`fileStorageId` for distributed cloud storage, `filePath` for local NFS execution).
    *   `users`: Stores user identity and RBAC `role`.

### 2. User & Role Management (`convex/users.ts`)
*   **Role**: Syncs Clerk Auth with our Database.
*   **How it works**: The `store` mutation is called when a user logs in. 
    *   **Crucial Logic**: We hardcoded specific logic here to make you the Admin. It checks `if (args.email === "1262252185@mitwpu.edu.in")`. If true, it assigns the `"admin"` role; otherwise, it assigns `"student"`.

### 3. Task Management (`convex/tasks.ts`)
*   **Role**: The CRUD API for the cluster workloads.
*   **Key Functions**:
    *   `submit` (Mutation): Called by the frontend to create a new task. Sets status to `queued`.
    *   `listByUser` (Query): Fetches tasks specifically for the logged-in user's dashboard.
    *   `updateResult` (Mutation): **This is the bridge endpoint.** The Python `admin_node.py` calls this function after the C Coordinator finishes a task. It updates the status to `completed`, stores the `executionTime`, and attaches links to the output files.

### 4. Metrics & Aggregation (`convex/stats.ts`)
*   **Role**: Calculating Dashboard KPIs.
*   **How it works**: Functions here query the `tasks` table and perform aggregations—like calculating the *Average Execution Time* by summing the `executionTime` of all `completed` tasks and dividing by the count. We cleaned this file up by removing legacy/unused queries (like `getLandingStats`) to keep the codebase lean.

---

### 🗣️ Presentation Talking Point (Connecting it Together)

> "The true power of our Web Portal is its reactivity. When a user submits a task via the Next.js frontend (`tasks.ts -> submit`), it goes into Convex. Our Python Bridge immediately sees this, pulls it down, and sends it to the C Coordinator. When the C Worker finishes 5 seconds later, the Bridge calls `tasks.ts -> updateResult`. Because our frontend charts (`WorkerReliabilityChart.tsx`) are bound to Convex via `useQuery`, the user's dashboard updates automatically with the new execution time without them ever reloading the page."
