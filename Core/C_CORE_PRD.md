# Campus Distributed Computing System — Fullstack PRD
> **For**: Antigravity Agentic IDE  
> **Stack**: Next.js 14 (App Router) · Node.js · Convex DB · Tailwind CSS  
> **Design Reference**: Dark-mode dashboard with coral/salmon accent cards, purple capacity widgets, light-blue map panels — high-density, data-rich, with an AI assistant sidebar  
> **Backend Integration**: C binary TCP sockets (Technical Overviewer on port 5000/5001)  
> **Version**: 1.0 | Feb 2026

---

## 1. Project Overview

### 1.1 What We're Building

A production-grade fullstack web application for a **Campus Distributed Computing System** that:

- Lets **students** submit compute tasks (Python scripts, ML jobs) through a sleek web UI
- Gives **admins** real-time visibility into workers, queues, resource usage, and system health
- Connects via **TCP socket bridge** to a C coordinator program that manages actual task execution across campus lab machines
- Features an **AI Operations Lead** assistant that surfaces actionable insights and automates responses

### 1.2 Design Aesthetic

Inspired by the reference image: **dark-mode data dashboard** with:

- **Background**: Near-black `#0E0F11` with dark card surfaces `#161719`
- **Accent Cards**: Coral/salmon `#E05A47` for revenue/task-volume hero cards
- **Capacity Widgets**: Purple/indigo `#6B5CE7` for worker capacity panels
- **Map/Points Panels**: Soft teal-blue `#B8DDE8` / `#A8D5E2` for location/worker map
- **Typography**: `DM Mono` for data/numbers, `Syne` for headings, `DM Sans` for body
- **Cards**: Rounded-2xl, subtle borders `rgba(255,255,255,0.06)`, mild glassmorphism
- **Charts**: Recharts with custom coral/purple palettes, minimal grid lines
- **AI Chat Panel**: Inline assistant card with quick-action pill buttons

---

## 2. Pages & Routes

```
/                          → Landing page (public)
/login                     → Auth page (student + admin)
/dashboard                 → Student dashboard (protected)
/dashboard/submit          → Task submission (protected)
/dashboard/tasks           → Task history (protected)
/dashboard/results/[id]    → Task result viewer (protected)
/admin                     → Admin overview (admin role)
/admin/workers             → Worker management (admin)
/admin/tasks               → All tasks queue (admin)
/admin/analytics           → Analytics & reports (admin)
/admin/settings            → System settings (admin)
```

---

## 3. Page Specifications

---

### 3.1 Landing Page (`/`)

**Goal**: Convince students and university IT that this system is worth using. Professional, trustworthy, modern.

#### Sections

**Hero**
- Full-viewport height
- Background: Dark `#0E0F11` with subtle animated grid (CSS keyframes)
- Headline: `"Your campus supercomputer, finally online."` — large, bold Syne font
- Sub-headline: `"Submit compute tasks. We route them to idle lab machines. You get results."`
- Two CTAs: `"Submit a Task →"` (coral filled) | `"Admin Login"` (ghost)
- Animated stat counters: `46 Subsystems` · `4 Nodes` · `~7s avg execution`
- Floating card mockup of the student dashboard (screenshot/illustration) at 30deg tilt

**How It Works** (3-step horizontal flow)
1. 📤 Submit your Python/ML script via web UI
2. ⚙️ Our C coordinator routes it to an idle lab machine
3. 📥 Download your result — in seconds

**Architecture Diagram Section**
- SVG or CSS-animated node diagram showing: Student → Admin Node → Technical Overviewer → Worker Stations
- Animate connection lines with dashed stroke-dashoffset animation
- Color code each node (coral = admin, purple = coordinator, teal = workers)

**Stats Bar** (full-width dark band)
- `Gross Task Volume` · `Active Workers` · `Avg Execution Time` · `Success Rate`
- Numbers animate up on scroll-into-view

**Feature Highlights** (3-column grid cards)
- 🔒 Policy Enforcement · ⚡ Sub-second Scheduling · 🔄 Fault Tolerance · 📊 Real-time Monitoring · 🤖 AI Operations Lead · 🗺️ Multi-location Support

**Footer**
- Campus Computing System · Team 5 · Feb 2026
- Links: GitHub · Docs · Admin

---

### 3.2 Auth Page (`/login`)

**Design**
- Split-screen: left = brand panel (dark with coral accent + animated system diagram), right = form
- Toggle between Student Login and Admin Login (pill toggle)
- Fields: University Email + Password
- Demo credential hint: `demo / demo` (dev mode banner)
- On success → redirect to `/dashboard` (student) or `/admin` (admin)

**Convex Integration**
- `auth.signIn()` mutation
- Session stored in Convex + cookie
- Role field: `"student"` | `"admin"`

---

### 3.3 Student Dashboard (`/dashboard`)

**Layout**: Sidebar nav (left, 60px collapsed) + main content grid

**Sidebar Nav Icons** (matching reference image)
- 🏠 Overview
- 📈 Analytics  
- 📦 Tasks
- 🖥️ Workers (read-only view)
- 🗺️ Map
- ⚙️ Settings

**Top Bar**
- Breadcrumb: `Dashboard / Overview`
- Search bar (styled like reference: white pill with search icon)
- Location selector dropdown: `"My University, Campus A"` 
- Notification bell with badge

---

#### 3.3.1 Overview Tab (Main Grid)

**Grid Layout** (CSS Grid, 3-column):

```
[TASK VOLUME CARD - large, coral]   [ALERT WIDGET]
[TASK VOLUME CARD continued]        [WORKER CAPACITY CARD - purple]
[WORKER MAP - teal]  [TIMING WHEEL] [AI OPERATIONS LEAD CARD]
```

---

**Card 1: Task Volume (Full Coral Card — mimics Revenue card)**
- Background: coral `#E05A47`
- Title: `TASKS SUBMITTED` in bold Syne
- Bar chart (Recharts BarChart): Mon–Sun showing task counts
- Selected bar highlighted black with tooltip
- Right panel metrics:
  - `TOTAL TASKS` with `+7.5%` green pill badge → large number e.g. `1,247`
  - `AVG EXECUTION TIME` with `+2.4%` pill → e.g. `18.5s`
  - Caption: "Growth vs. last week"
- Dropdowns: `this week` | `tasks, #`

**Card 2: Stabilizing Alert (top-right, dark card)**
- Yellow warning icon
- Title: `QUEUE PRESSURE`  
- Body: `Approve task submissions and check Worker availability. Peak window in`
- Red countdown timer: `2:59:12`
- Arrow expand button

**Card 3: Worker Capacity (purple card)**
- Background: indigo `#6B5CE7`
- Title: `WORKER CAPACITY`
- Day columns: Mon–Sun with circular % badges
- Example: `78%` · `82%` · `91%` (highlighted/darkened = peak) · `88%` · `95%` · `93%` · `70%`
- Area chart beneath showing capacity curves
- Legend: `Lab A` · `Lab B` · `Lab C` (colored dots)
- Dropdown: `this week`

**Card 4: Worker Map (teal/light blue card)**
- Background: teal `#B8DDE8`
- Title: `WORKERS`
- Filter: `all workers` dropdown + `profitability rate` dropdown
- Stylized campus map (SVG or static image with overlaid pins)
- Pins with labels: `Lab Building A — Astoria, NY` with popup card showing `+1.1%`
- Red location pins for active workers
- Expand button (↗)

**Card 5: Operational Timing (dark card)**
- Title: `OPERATIONAL TIMING`
- Radial clock/wheel chart (custom SVG or Recharts RadarChart)
- Peak hours highlighted in coral (9am–3pm arc)
- Labels: 12, 3, 6, 9 compass points
- Status legend: `Peak` (red dot) · `Completion` (gray dot)
- Current time stamp: `12:47:33`
- Timezone: `UTC-5`

**Card 6: AI Operations Lead (dark card, right column)**
- Title: `AI OPERATIONS LEAD` with expand button
- Avatar + AI persona
- Message bubble: `"Hi [Name], The system shows strong task throughput, but two flags need attention: Execution queue is building and Worker capacity is at 91%. Let's initiate optimization."`
- Highlighted inline values: queue size `28` · worker name `Lab A` in colored spans
- Quick action pills:
  - `🔍 Show queue status` (dark pill)
  - `📋 Initiate rebalance` (dark pill)
- Input bar: `Ask something or choose to start` + mic icon + plus button

---

#### 3.3.2 Task Submission (`/dashboard/submit`)

**Form Card** (centered, max-w-2xl)
- Heading: `Submit a Compute Task`
- Fields:
  - Task Name (text input)
  - Task Type dropdown: `Python Script` | `Data Analysis` | `ML Training` | `Simulation`
  - Priority: pill toggle — `Standard` | `High` (professor only)
  - File Upload Zone: drag-and-drop with dashed border, file type validation (`.py`, `.sh`, `.r`)
  - Resource Requirements (collapsible advanced):
    - CPU Cores: 1–8 slider
    - Memory: 512MB–16GB slider
    - Max Execution Time: dropdown
  - Notes / Description: textarea
- Submit Button: coral, full-width, `"Submit Task →"`
- Status: real-time feedback after submit (queued → assigned → executing → complete)

**Convex Mutation**: `tasks.submit(payload)` → writes to `tasks` table → triggers C bridge

---

#### 3.3.3 Task History (`/dashboard/tasks`)

**Table/List View**
- Filter bar: Status (All / Queued / Running / Completed / Failed) · Date range · Search
- Table columns: `Task ID` · `Name` · `Type` · `Status` (colored badge) · `Submitted` · `Duration` · `Worker` · `Actions`
- Row hover: highlight with subtle coral left-border
- Status badges:
  - 🟡 Queued · 🔵 Running (pulsing dot) · 🟢 Completed · 🔴 Failed · ⚫ Cancelled
- Actions: `View Results` · `Download` · `Retry` (if failed)
- Pagination + infinite scroll

**Convex Query**: `tasks.listByUser(userId)` — real-time via `useQuery`

---

#### 3.3.4 Task Result Viewer (`/dashboard/results/[id]`)

**Layout**
- Header: Task name, ID, status badge, duration
- Two-panel: left = metadata, right = output
- Metadata: Worker assigned · Node · Start/end time · Exit code · Resources used
- Output panel: monospace dark terminal-style box with stdout content
- Download button: `.txt` file
- Re-run button (creates new task from same file)

---

### 3.4 Admin Dashboard (`/admin`)

**Same sidebar layout** but with admin-only items: Workers · All Tasks · Analytics · Settings

---

#### 3.4.1 Admin Overview

**Same grid as student dashboard PLUS:**

**System Health Bar** (top of content area)
- Row of mini status pills: `Coordinator: Online ✓` · `Worker 1: Idle` · `Worker 2: Executing` · `DB: Healthy` · `Latency: 12ms`
- Real-time via Convex + socket bridge

**Additional Cards:**
- `SYSTEM THROUGHPUT`: line chart of tasks/hour over 24h
- `FAILURE RATE`: donut chart (completed vs failed vs timeout)
- `RESOURCE ALLOCATION`: stacked bar chart (CPU/Memory per worker)

---

#### 3.4.2 Worker Management (`/admin/workers`)

**Worker Cards Grid** (responsive, 2-3 col)

Each card shows:
- Worker ID + hostname
- Status badge: `Idle` (green) | `Executing` (blue pulse) | `Offline` (red)
- Current task (if executing): task ID + progress bar
- CPU usage: mini sparkline
- Memory: progress bar
- Last heartbeat: `X seconds ago`
- Software inventory: `Python 3.11 ✓` · `Node.js ✓`
- Actions: `Force Stop` · `View Logs` · `Remove`

**Real-time**: Convex query polling heartbeats from C bridge every 10s

---

#### 3.4.3 All Tasks Queue (`/admin/tasks`)

Same as student task history but:
- Shows ALL users' tasks
- Extra column: `Student / User`
- Admin actions: `Cancel Task` · `Reassign Worker` · `Boost Priority`
- Batch select + bulk actions

---

#### 3.4.4 Analytics (`/admin/analytics`)

**Charts Page**

Row 1:
- **Tasks Over Time**: Area chart (7d / 30d / 90d)
- **Worker Utilization**: Grouped bar chart by worker

Row 2:
- **Success Rate Trend**: Line chart
- **Execution Time Distribution**: Histogram

Row 3:
- **Peak Hour Heatmap**: 7-day × 24-hour grid (like GitHub contributions)
- **Top Users by Task Count**: horizontal bar chart

**Export**: `Download CSV` · `Download PDF` buttons

---

#### 3.4.5 Settings (`/admin/settings`)

Tabs:
1. **System** — Coordinator IP, ports (5000/5001), reconnect button
2. **Policy** — Max tasks per student, allowed file types, max execution time, quota limits
3. **Workers** — Allowed worker IPs whitelist, heartbeat timeout config
4. **Users** — User management table (add/remove/role change)
5. **Notifications** — Alert thresholds, email config

---

## 4. Data Models (Convex Schema)

```typescript
// convex/schema.ts

export default defineSchema({
  users: defineTable({
    email: v.string(),
    name: v.string(),
    role: v.union(v.literal("student"), v.literal("admin")),
    createdAt: v.number(),
    taskCount: v.number(),
    quota: v.number(), // max tasks allowed
  }).index("by_email", ["email"]),

  tasks: defineTable({
    taskId: v.string(),          // e.g. "task_12345"
    userId: v.id("users"),
    name: v.string(),
    type: v.string(),            // "python" | "ml" | "analysis"
    status: v.string(),          // "queued" | "assigned" | "executing" | "completed" | "failed" | "timeout"
    priority: v.number(),        // 1=low, 2=normal, 3=high
    filePath: v.string(),
    outputPath: v.optional(v.string()),
    workerId: v.optional(v.number()),
    submittedAt: v.number(),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    executionTime: v.optional(v.number()),
    exitCode: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
    cpuCores: v.number(),
    memoryMb: v.number(),
    maxExecutionTime: v.number(),
    retryCount: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_submitted", ["submittedAt"]),

  workers: defineTable({
    workerId: v.number(),
    hostname: v.string(),
    ipAddress: v.string(),
    status: v.string(),          // "idle" | "executing" | "offline"
    currentTaskId: v.optional(v.string()),
    cpuUsagePercent: v.number(),
    memoryUsedMb: v.number(),
    lastHeartbeat: v.number(),
    softwareInventory: v.array(v.string()),
    capabilities: v.object({
      hasPython: v.boolean(),
      hasNode: v.boolean(),
      maxCpuCores: v.number(),
      maxMemoryMb: v.number(),
    }),
  }).index("by_status", ["status"]),

  systemMetrics: defineTable({
    timestamp: v.number(),
    totalTasks: v.number(),
    completedTasks: v.number(),
    failedTasks: v.number(),
    activeWorkers: v.number(),
    avgExecutionTime: v.number(),
    queueLength: v.number(),
  }).index("by_timestamp", ["timestamp"]),

  alerts: defineTable({
    type: v.string(),            // "QUEUE_PRESSURE" | "WORKER_OFFLINE" | "TASK_FAILED"
    severity: v.string(),        // "info" | "warning" | "critical"
    message: v.string(),
    acknowledged: v.boolean(),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  }).index("by_acknowledged", ["acknowledged"]),

  auditLog: defineTable({
    userId: v.optional(v.id("users")),
    action: v.string(),
    entityType: v.string(),
    entityId: v.string(),
    details: v.string(),
    timestamp: v.number(),
  }).index("by_timestamp", ["timestamp"]),
});
```

---

## 5. Convex Functions

```typescript
// Key mutations and queries needed

// tasks.ts
export const submitTask = mutation(...)       // Create task, enforce quota, notify C bridge
export const updateTaskStatus = mutation(...) // Called by C bridge adapter when status changes
export const listUserTasks = query(...)       // Student's own tasks, real-time
export const listAllTasks = query(...)        // Admin: all tasks with filters
export const getTaskById = query(...)

// workers.ts  
export const upsertWorker = mutation(...)     // Called by C bridge on heartbeat
export const listWorkers = query(...)         // Real-time worker status
export const getWorkerStats = query(...)

// metrics.ts
export const recordMetrics = mutation(...)    // Called every minute by bridge
export const getMetricsHistory = query(...)   // For analytics charts

// alerts.ts
export const createAlert = mutation(...)
export const acknowledgeAlert = mutation(...)
export const listActiveAlerts = query(...)

// users.ts
export const getUserProfile = query(...)
export const updateUserQuota = mutation(...)  // Admin only
```

---

## 6. Admin Node (Python Bridge Service)

This is a **Python-based admin node** (`admin/admin_node.py`) that:
1. Connects to C Coordinator via TCP socket (port 5000)
2. Provides task submission interface (CLI or API for Convex integration)
3. Forwards tasks to C coordinator as JSON (4-byte length prefix)
4. Receives results/status updates from C coordinator
5. Can update Convex via HTTP actions or serve as standalone bridge

```
Next.js App ←→ Convex DB ←→ Admin Node (Python) ←→ C Coordinator (TCP:5000)
                                                         ↕
                                                   C Workers (TCP:5001, managed by coordinator)
```

### Bridge Message Protocol

**Bridge → Coordinator** (when new task submitted):
```json
{
  "type": "NEW_TASK",
  "task_id": "task_12345",
  "file_path": "/shared/tasks/task_12345.py",
  "priority": 2,
  "resource_requirements": {
    "cpu_cores": 2,
    "memory_mb": 4096
  }
}
```

**Coordinator → Bridge** (task updates):
```json
{
  "type": "TASK_COMPLETED",
  "task_id": "task_12345",
  "worker_id": 1,
  "execution_time": 127.5,
  "output_file": "/shared/results/task_12345_output.txt",
  "exit_code": 0
}
```

**Coordinator → Bridge** (worker heartbeat):
```json
{
  "type": "HEARTBEAT",
  "worker_id": 2,
  "status": "idle",
  "cpu_usage_percent": 15.3,
  "memory_used_mb": 2048
}
```

### Admin Node File: `admin/admin_node.py`
```python
#!/usr/bin/env python3
"""
Admin Node / Bridge Service
Responsibilities:
1. TCP client to coordinator at COORDINATOR_HOST:5000
2. Send/receive 4-byte length-prefixed JSON messages
3. Provide task submission interface (CLI, API, or Convex HTTP integration)
4. Handle incoming events → call Convex HTTP actions to update DB (optional)
5. Reconnect logic with exponential backoff
6. Can run standalone or integrated with Convex
"""

import socket
import struct
import json
import sys
import os

COORDINATOR_HOST = os.getenv("COORDINATOR_HOST", "localhost")
COORDINATOR_PORT = 5000
CONVEX_URL = os.getenv("CONVEX_URL")  # Optional

def send_json_message(sock, data):
    """Send 4-byte length prefix + JSON payload"""
    json_str = json.dumps(data)
    json_bytes = json_str.encode('utf-8')
    length = struct.pack('!I', len(json_bytes))
    sock.sendall(length + json_bytes)

def receive_json_message(sock):
    """Receive 4-byte length prefix + JSON payload"""
    length_data = sock.recv(4)
    if len(length_data) != 4:
        return None
    length = struct.unpack('!I', length_data)[0]
    data = sock.recv(length)
    return json.loads(data.decode('utf-8'))

def submit_task(coordinator_host, coordinator_port, task_data):
    """Submit a task to the coordinator"""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.connect((coordinator_host, coordinator_port))
    send_json_message(sock, task_data)
    
    # Wait for response
    response = receive_json_message(sock)
    sock.close()
    return response

# Example usage and CLI interface in the file
```

**Standalone Usage:**
```bash
python3 admin/admin_node.py submit task1.py
```

**Convex Integration:**
The admin node can also expose an HTTP endpoint or be called by Convex HTTP actions to bridge the gap between Convex and the C coordinator.

---

## 7. Tech Stack Details

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 14 (App Router) | RSC + client components |
| Database | Convex | Real-time queries, mutations, HTTP actions |
| Auth | Convex Auth (or next-auth + Convex) | Email/password, role-based |
| Styling | Tailwind CSS + custom CSS vars | Dark theme, coral/purple palette |
| Charts | Recharts | Bar, Line, Area, Radar, custom SVG |
| Animations | Framer Motion | Page transitions, card animations |
| Icons | Lucide React | Consistent icon set |
| File Upload | react-dropzone + Next.js API route | Saves to /shared/tasks/ |
| Admin Node | Python 3.x (admin_node.py) | TCP bridge ↔ C Coordinator, task submission CLI/API |
| Coordinator | C (gcc, pthreads, cJSON) | Multi-file modular structure in coordinator/ |
| Worker | C (gcc, pthreads, cJSON) | Single-file worker.c |
| Fonts | Syne (headings) · DM Mono (data) · DM Sans (body) | Google Fonts |

---

## 8. Component Architecture

```
src/
├── app/
│   ├── layout.tsx                    # Root layout, font setup
│   ├── page.tsx                      # Landing page
│   ├── login/page.tsx
│   ├── dashboard/
│   │   ├── layout.tsx               # Sidebar + auth guard
│   │   ├── page.tsx                 # Overview grid
│   │   ├── submit/page.tsx
│   │   ├── tasks/page.tsx
│   │   └── results/[id]/page.tsx
│   └── admin/
│       ├── layout.tsx               # Admin sidebar + role guard
│       ├── page.tsx                 # Admin overview
│       ├── workers/page.tsx
│       ├── tasks/page.tsx
│       ├── analytics/page.tsx
│       └── settings/page.tsx
│
├── components/
│   ├── ui/                          # Base components
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Modal.tsx
│   │
│   ├── dashboard/                   # Dashboard-specific
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   ├── TaskVolumeCard.tsx       # Big coral card
│   │   ├── WorkerCapacityCard.tsx   # Purple card
│   │   ├── WorkerMapCard.tsx        # Teal map card
│   │   ├── OperationalTimingCard.tsx # Clock wheel
│   │   ├── AlertCard.tsx
│   │   ├── AIOperationsLead.tsx     # Chat assistant
│   │   └── SystemHealthBar.tsx      # Admin only
│   │
│   ├── charts/
│   │   ├── TaskBarChart.tsx
│   │   ├── CapacityAreaChart.tsx
│   │   ├── TimingWheel.tsx          # Custom SVG clock
│   │   ├── HeatmapChart.tsx
│   │   └── MetricsLineChart.tsx
│   │
│   ├── tasks/
│   │   ├── TaskSubmitForm.tsx
│   │   ├── TaskTable.tsx
│   │   ├── TaskRow.tsx
│   │   ├── TaskStatusBadge.tsx
│   │   └── ResultViewer.tsx
│   │
│   ├── workers/
│   │   ├── WorkerCard.tsx
│   │   ├── WorkerGrid.tsx
│   │   └── WorkerStatusDot.tsx
│   │
│   └── landing/
│       ├── Hero.tsx
│       ├── HowItWorks.tsx
│       ├── ArchitectureDiagram.tsx
│       ├── StatsBar.tsx
│       └── FeatureGrid.tsx
│
├── convex/
│   ├── schema.ts
│   ├── tasks.ts
│   ├── workers.ts
│   ├── metrics.ts
│   ├── alerts.ts
│   └── users.ts
│
├── admin/                           # Python admin node (bridge)
│   ├── admin_node.py               # Main TCP bridge to C coordinator
│   ├── test_simple.py              # Simple task test script
│   ├── test_prime.py               # Prime calculation test
│   ├── QUICKSTART.md               # Admin node usage guide
│   └── setup_admin.sh              # Setup script
│
├── coordinator/                     # C Coordinator (Technical Overviewer)
│   ├── Makefile
│   ├── coordinator                 # Compiled binary
│   ├── coordinator.log             # Runtime logs
│   ├── src/
│   │   ├── main.c                  # Entry point
│   │   ├── coordinator.c           # Main coordination logic
│   │   ├── queue.c                 # Task queue implementation
│   │   ├── worker_registry.c       # Worker tracking
│   │   ├── task_assignment.c       # TAMS scheduling
│   │   └── network.c               # TCP socket utilities
│   └── include/
│       ├── coordinator.h
│       ├── queue.h
│       ├── network.h
│       └── (other headers)
│
├── worker.c                         # C Worker (single file)
│
└── lib/
    ├── constants.ts                 # Colors, config
    └── utils.ts                     # Formatting helpers
```

---

## 9. Design System (Tokens)

```css
/* globals.css */
:root {
  /* Core palette */
  --bg-base: #0E0F11;
  --bg-card: #161719;
  --bg-card-hover: #1C1E21;
  --border: rgba(255,255,255,0.06);

  /* Accent colors */
  --coral: #E05A47;
  --coral-light: #E87060;
  --purple: #6B5CE7;
  --purple-light: #7B6CF7;
  --teal: #B8DDE8;
  --teal-dark: #2A4A55;

  /* Text */
  --text-primary: #F4F4F5;
  --text-secondary: #A1A1AA;
  --text-muted: #52525B;

  /* Status */
  --success: #22C55E;
  --warning: #F59E0B;
  --danger: #EF4444;
  --info: #3B82F6;

  /* Font families */
  --font-heading: 'Syne', sans-serif;
  --font-mono: 'DM Mono', monospace;
  --font-body: 'DM Sans', sans-serif;
}
```

---

## 10. Real-time Data Flow

```
Student submits task via web form
  → Next.js API route saves file to /mnt/c/shared/tasks/
  → Convex mutation creates task record (status: "queued")
  → Convex real-time pushes update to all dashboard subscribers

Admin Node (Python) polls Convex for "queued" tasks (every 1s)
  → Detects new task
  → Sends NEW_TASK JSON to C Coordinator via TCP (4-byte prefix + JSON)

C Coordinator processes task
  → Assigns to worker → sends TASK_ASSIGNMENT
  → Admin node receives nothing (coordinator talks to workers directly)

C Worker executes task
  → Sends TASK_RESULT to C Coordinator

C Coordinator forwards result to Admin Node
  → Sends TASK_COMPLETED JSON to Admin Node

Admin Node receives TASK_COMPLETED
  → Calls Convex HTTP action: updateTaskStatus(task_id, "completed", ...)
  → Convex updates DB → real-time push to student dashboard

Student sees: "Task 12345 | Status: Completed ✓ | Download"
  → No page refresh needed (Convex real-time)
```

---

## 11. Key UI Behaviors

### Real-time Updates
- All dashboard cards use `useQuery` from Convex — auto-updates without polling
- Task status badge animates when status changes (Framer Motion layout animation)
- Worker status dots pulse when executing

### AI Operations Lead
- Input sends message to Claude API (or mock) with system context: current queue length, worker statuses, alert list
- Returns natural language insight + optional action (button to execute)
- Quick action pills: hardcoded common actions for MVP

### Responsive Behavior
- Dashboard: sidebar collapses to icons on `< 1280px`, hamburger on mobile
- Cards: responsive grid — 3-col on desktop, 2-col on tablet, 1-col on mobile
- Charts: fixed heights with overflow: hidden, mobile-friendly tooltips

### Loading States
- Skeleton loaders for all cards (matching card shape exactly)
- Chart placeholders: animated shimmer bars
- Table: skeleton rows

### Empty States
- No tasks: "Submit your first task →" CTA
- No workers: "Waiting for workers to connect..." with spinner
- No data: illustrated empty state with relevant copy

---

## 12A. Current C Implementation Structure

The C components are currently implemented with the following structure:

### Coordinator (Multi-file Modular Architecture)

**Location**: `coordinator/`

**Directory Structure**:
```
coordinator/
├── Makefile              # Build configuration
├── coordinator           # Compiled binary
├── coordinator.log       # Runtime logs
├── src/
│   ├── main.c           # Program entry point
│   ├── coordinator.c    # Core coordination logic
│   ├── queue.c          # Task queue (linked list)
│   ├── worker_registry.c # Worker tracking
│   ├── task_assignment.c # TAMS scheduling
│   └── network.c        # TCP socket send/receive
└── include/
    ├── coordinator.h
    ├── queue.h
    ├── network.h
    └── (other headers)
```

**Build & Run**:
```bash
cd coordinator
make clean && make
./coordinator
# Output: [ADMIN] Listening on port 5000
#         [WORKER] Listening on port 5001
```

**Features Implemented**:
- ✅ TCP server on port 5000 (admin/bridge connection)
- ✅ TCP server on port 5001 (multiple worker connections via `select()`)
- ✅ Task queue with linked list
- ✅ Worker registry with status tracking
- ✅ TAMS task assignment logic
- ✅ 4-byte length-prefixed JSON protocol
- ✅ Heartbeat monitoring
- ✅ Logging to coordinator.log

---

### Worker (Single-file Architecture)

**Location**: `worker.c` (root directory)

**Compilation**:
```bash
gcc -Wall -Wextra -pthread -o worker worker.c -lcjson
```

**Run**:
```bash
./worker <coordinator_host> 5001
# Example: ./worker localhost 5001
```

**Features Implemented**:
- ✅ TCP client to coordinator on port 5001
- ✅ REGISTER message on connection
- ✅ Heartbeat thread (sends HEARTBEAT every 10s)
- ✅ Receive TASK_ASSIGNMENT messages
- ✅ Execute Python tasks using `system()`
- ✅ Send TASK_RESULT back to coordinator
- ✅ 4-byte length-prefixed JSON protocol

---

### Admin Node (Python Bridge)

**Location**: `admin/`

**Files**:
- `admin_node.py` — Main TCP bridge to coordinator
- `test_simple.py` — Simple task submission test
- `test_prime.py` — Prime calculation test task
- `QUICKSTART.md` — Usage documentation
- `setup_admin.sh` — Environment setup

**Usage**:
```bash
cd admin
python3 admin_node.py
# Or use test scripts:
python3 test_simple.py
```

**Features**:
- ✅ Connect to coordinator on port 5000
- ✅ Send NEW_TASK messages (4-byte prefix + JSON)
- ✅ Receive TASK_COMPLETED/TASK_FAILED responses
- ✅ CLI interface for task submission
- ⏳ Convex integration (planned)

---

### Current Data Flow

```
Python Admin Node (port 5000) ──TCP──> C Coordinator
                                            │
                                            │ Port 5001
                                            ↓
                                    C Worker(s)
                                            │
                                            │ Execute Python
                                            ↓
                                    /mnt/c/shared/results/
```

**Tested & Working**:
1. ✅ Coordinator starts and listens on both ports
2. ✅ Worker connects and registers
3. ✅ Worker sends heartbeats every 10s
4. ✅ Admin node can send tasks via Python script
5. ✅ Tasks execute on worker
6. ✅ Results saved to shared directory

**Next Integration Step**:
Connect Convex → Admin Node → Coordinator for full stack integration

---

## 12B. Environment Variables

```bash
# .env.local (Next.js)
NEXT_PUBLIC_CONVEX_URL=https://xxx.convex.cloud

# admin/.env (Python Admin Node)
CONVEX_URL=https://xxx.convex.cloud
CONVEX_DEPLOY_KEY=prod:xxx
COORDINATOR_HOST=localhost
COORDINATOR_PORT=5000
SHARED_TASKS_PATH=/mnt/c/shared/tasks
SHARED_RESULTS_PATH=/mnt/c/shared/results
```

---

## 13. Development Phases

### Phase 1 (Day 1-2): Foundation
- [ ] Next.js project scaffold with Tailwind + Convex setup
- [ ] Convex schema + basic mutations/queries
- [ ] Auth (login page, session, role guard)
- [ ] Sidebar layout component
- [ ] Design system (CSS vars, fonts, base components)
- [ ] Landing page (Hero + How It Works)

### Phase 2 (Day 2-3): Core Dashboard
- [ ] Task Volume Card (coral, with bar chart)
- [ ] Worker Capacity Card (purple, with area chart)
- [ ] Alert Card
- [ ] Task submission form
- [ ] Task history table with real-time status
- [ ] AI Operations Lead card (mock responses)

### Phase 3 (Day 3): Admin + Worker Management
- [ ] Admin overview (same grid + system health bar)
- [ ] Worker cards grid
- [ ] All tasks queue (admin view)
- [ ] Operational Timing wheel chart
- [ ] Worker Map card

### Phase 4 (Day 4): Admin Node + Integration
- [ ] Python admin node (TCP client + Convex HTTP actions)
- [ ] C Coordinator and Worker compilation and testing
- [ ] End-to-end test: submit via UI → C coordinator → result back
- [ ] Real-time status updates flowing through
- [ ] File upload + download working

### Phase 5 (Day 5): Polish
- [ ] Analytics page (charts)
- [ ] Settings page
- [ ] Landing page complete
- [ ] Animation pass (Framer Motion)
- [ ] Mobile responsive pass
- [ ] Error states + loading skeletons

---

## 14. Demo Checklist

Before demo:
- [ ] Convex deployment live
- [ ] C Coordinator compiled and running (`coordinator/coordinator`)
- [ ] C Worker(s) compiled and connected (`./worker localhost 5001`)
- [ ] Python admin node running and connected to coordinator
- [ ] Test user accounts: `demo@campus.edu / demo` (student) + `admin@campus.edu / demo` (admin)
- [ ] task1.py and task2.py uploaded to `/mnt/c/shared/tasks/`
- [ ] Real-time updates verified: submit → complete < 10s

Demo flow:
1. Open landing page → explain the problem
2. Login as student → show dashboard (task volume card, workers online)
3. Submit task1.py → watch status update in real-time
4. Switch to admin dashboard → show worker status, task queue
5. Submit task1.py + task2.py simultaneously → show parallel execution on 2 workers
6. Download result → show output

---

## 15. Success Criteria

| Criteria | Target |
|---|---|
| Task submission to result | < 15 seconds |
| Real-time status updates | < 500ms latency |
| Worker heartbeat refresh | Every 10 seconds |
| Dashboard load time | < 2 seconds |
| Concurrent tasks demonstrated | 2 tasks, 2 workers |
| Mobile responsive | All pages functional on 375px |

---

*PRD Version 1.0 — Campus Distributed Computing System — Feb 2026*  
*Build this. It's impressive. 🚀*

---

## 16. Integration Guide: Next.js + Convex

This section details the steps to connect the existing Core C system with the future Next.js + Convex fullstack application.

### 16.1 Prerequisites

1.  **Convex Project**: A Convex project must be created (`npx convex dev`).
2.  **Environment Variables**:
    -   `CONVEX_URL`: The URL of your Convex deployment.
    -   `CONVEX_DEPLOY_KEY`: A deploy key for the Admin Node to authenticate with Convex (if running outside the Next.js dev environment).
    -   `COORDINATOR_HOST`: IP address of the machine running the C Coordinator (default: `localhost`).

### 16.2 Python Admin Node Setup

The `admin/admin_node.py` script serves as the bridge. It needs to be updated to:

1.  **Install Dependencies**:
    ```bash
    pip install convex python-dotenv
    ```

2.  **Initialize Convex Client**:
    Uncomment the Convex client initialization lines in `admin_node.py`:
    ```python
    from convex import Convex
    convex_client = Convex(os.getenv("CONVEX_URL"))
    ```

3.  **Poll for New Tasks**:
    Implement a polling loop that queries `tasks` table in Convex for status="queued".
    ```python
    # Pseudo-code
    tasks = convex_client.query("tasks:listQueued")
    for task in tasks:
        # Download file from Shared Storage or Convex Storage
        # Submit to C Coordinator via TCP
        submit_task(sock, local_file_path, ...)
        # Update Convex status to "assigned"
        convex_client.mutation("tasks:updateStatus", {"id": task["_id"], "status": "assigned"})
    ```

4.  **Push Updates**:
    Modify `handle_task_completed` and `handle_task_failed` to call Convex mutations.
    ```python
    def handle_task_completed(msg):
        # ... existing logic ...
        convex_client.mutation("tasks:complete", {
            "taskId": msg["task_id"],
            "output": output_content,
            "duration": msg["execution_time"]
        })
    ```

### 16.3 Shared Storage Strategy

For the MVP, use a **Shared File System** (e.g., `/mnt/shared/tasks`) between the Next.js API (running locally) and the C Workers (running locally or in WSL).

-   **Next.js**: Writes uploaded files to `/mnt/shared/tasks/`.
-   **Admin Node**: Reads from `/mnt/shared/tasks/` and sends path to Coordinator.
-   **Worker**: Reads file from `/mnt/shared/tasks/` and executes.
-   **Results**: Worker writes to `/mnt/shared/results/`.

*For production/cloud deployment, this would be replaced by S3 or Convex File Storage, where workers download files via HTTP.*