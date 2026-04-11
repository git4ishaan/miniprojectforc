# FOP-2026 Core Module Explanation

This document provides a detailed technical breakdown of the `Core` directory components. It is designed to help you explain the system architecture during your presentation.

---

## 🏗️ High-Level Architecture

The system follows a **Hub-and-Spoke** architecture with three main components:

1.  **Admin Node (The Bridge)**: Connects the Web/DB world (Convex) with the C/System world. It polls for tasks and pushes them to the Coordinator.
2.  **Coordinator (The Brain)**: A high-performance C server that manages the cluster. It tracks active workers, maintains a task queue, and assigns tasks to idle machines.
3.  **Worker (The Muscle)**: A lightweight C program running on each lab machine. It executes the actual Python/ML scripts and reports results back.

---

## 📂 Module 1: Admin Node (`Core/admin`)

The Admin Node is the **Integration Layer**. It bridges the gap between the modern full-stack web app and the low-level systems programming components.

### Key Files
*   **`convex_bridge.py`**: The heart of the integration.
    *   **Role**: Logic Bridge.
    *   **Function**:
        *   **Polling**: It constantly checks Convex DB (every 2s) for tasks with status `queued`.
        *   **Translation**: Converts Convex task objects into the JSON protocol understood by the C Coordinator.
        *   **Submission**: Connects to the Coordinator via TCP (Port 5000) and sends the `NEW_TASK` message.
        *   **Updates**: Listens for `TASK_COMPLETED` or `WORKER_UPDATE` messages from the Coordinator and pushes these changes back to Convex DB (real-time dashboard updates).
*   **`admin_node.py`**: The CLI interface.
    *   **Role**: Command Line Tool.
    *   **Function**: Allows manual task submission specifically for testing or local operations without the web UI.

### 🗣️ Presentation Talking Point
> "The Admin Node acts as a translator. It allows our modern Next.js web application to 'speak' to our low-level C distributed system without them needing to know about each other directly."

---

## 🧠 Module 2: Coordinator (`Core/coordinator`)

The Coordinator is the **Central Manager**. It is written in C for performance and stability, acting as the single source of truth for the cluster state.

### Key Files
*   **`src/coordinator.c`**: The main server logic.
    *   **Role**: State Machine & Router.
    *   **Function**:
        *   **Socket Server**: Listens on two ports: `5000` (for Admin) and `5001` (for Workers).
        *   **Worker Registry**: Keeps an in-memory list of all connected workers (`worker_list`), tracking their status (IDLE, BUSY, OFFLINE) and resources (RAM, GPU).
        *   **Task Queue**: Implements a FIFO (First-In-First-Out) queue for tasks waiting for a worker.
        *   **Scheduler**: When a worker becomes IDLE, the Coordinator immediately checks the queue and assigns the next available task (`TASK_ASSIGNMENT` message).

### 🗣️ Presentation Talking Point
> "The Coordinator is the brain of the operation. It's built in C to handle high-concurrency connections efficiently. It creates a dynamic registry of all lab machines and intelligently routes tasks to idle workers to maximize cluster utilization."

---

## 💪 Module 3: Worker (`Core/worker`)

The Worker is the **Execution Engine**. It runs on the actual lab computers. It is designed to be lightweight and robust.

### Key Files
*   **`worker.c`**: The main agent loop.
    *   **Role**: Connection Manager.
    *   **Function**:
        *   **Registration**: On startup, it inspects its own hardware (CPU, RAM, GPU) and registers with the Coordinator.
        *   **Event Loop**: Waits for messages from the Coordinator.
*   **`executor.c`**: The execution logic.
    *   **Role**: Task Runner.
    *   **Function**:
        *   **Environment Setup**: Creates a sandbox directory (`/tmp/task_XXX`).
        *   **Downloads**: Fetches the script and datasets from the URL provided by the task.
        *   **Execution**: Uses `system()` calls to run the Python script. It enforces timeouts and resource constraints.
        *   **Result Handling**: Captures `stdout` (logs), `exit_code`, and output files. It then zips/uploads results and notifies the Coordinator.

### 🗣️ Presentation Talking Point
> "Each Worker node is a self-contained execution unit. We designed it to be 'dumb' but robust—it simply executes what it's told and reports back, ensuring that if one node fails, it doesn't bring down the entire system."

---

## 🔄 The Lifecycle of a Task (For Demo)

1.  **Submit**: User executes a task on the Web Portal. -> **Convex DB**.
2.  **Pickup**: `convex_bridge.py` sees the new task. -> **Admin Node**.
3.  **Route**: Admin Node sends `NEW_TASK` to **Coordinator**.
4.  **Queue/Assign**: Coordinator checks for an IDLE worker. -> **Worker**.
5.  **Execute**: Worker downloads script, runs `python script.py`, and captures output.
6.  **Report**: Worker sends `TASK_RESULT` back to **Coordinator**.
7.  **Sync**: Coordinator forwards result to **Admin Node**, which updates **Convex DB**.
8.  **View**: User sees "Completed" on the dashboard instantly.

---

## 🔬 Deep Dive: C Implementation Details

Since this is a C programming project, here are the specific systems programming concepts we implemented:

### 1. Data Structures (Linked Lists)
We use **Singly Linked Lists** to manage state dynamically. This avoids fixed-size arrays and allows the system to scale.

*   **`Task` Struct** (`coordinator.h`): Nodes in the task queue.
    ```c
    typedef struct Task {
        char task_id[64];
        int priority;
        struct Task *next; // Pointer to next task
    } Task;
    ```
*   **`Worker` Struct** (`coordinator.h`): Registry of connected nodes.
    ```c
    typedef struct Worker {
        int worker_id;
        int socket_fd;
        struct Worker *next; // Pointer to next worker
    } Worker;
    ```

### 2. Concurrency Control (Mutexes)
The Coordinator is **Multi-threaded**. Multiple workers and the admin node are connected simultaneously. To prevent race conditions (e.g., two threads trying to assign the same task), we use **POSIX Mutexes** (`pthread_mutex_t`).

*   **Global Locks**:
    *   `queue_mutex`: Protects the `task_queue` linked list.
    *   `worker_mutex`: Protects the `worker_list`.
*   **Critical Sections**:
    ```c
    // Example from coordinator.c
    pthread_mutex_lock(&queue_mutex);
    // CRITICAL SECTION: Safe to modify linked list
    qm_enqueue(new_task);
    pthread_mutex_unlock(&queue_mutex);
    ```

### 3. Network Programming (TCP Sockets)
We use raw **BSD Sockets** for communication.
1.  **`socket()`**: Create an endpoint.
2.  **`bind()`**: Attach to port 5000/5001.
3.  **`listen()`**: Wait for connections.
4.  **`accept()`**: Blocking call that returns a new file descriptor (`sockfd`) for each client.
5.  **`select()` or Threads**: We use a **Thread-per-Connection** model. For every `accept()`, we spawn a new `pthread` to handle that specific client (Worker or Admin).

### 4. Process Execution (`fork` / `exec` abstraction)
The Worker executes Python scripts using `system()` and `popen()`.
*   **`system()`**: Executes a shell command (e.g., `python3 script.py`). It essentially does a `fork()`, `exec()`, and `waitpid()` sequence.
*   **`popen()`**: Opens a process *and* a pipe to read its output (stdout). We use this to capture hardware info via `nvidia-smi`.

### 5. Serialization (cJSON)
C doesn't have built-in JSON support. We use the **cJSON** library to parse incoming messages and format outgoing responses. This ensures our C binary can talk to our Python admin node and TypeScript frontend.

---

## 🚀 Level 3: Expert / Systems Internals

*Essential for answering "How does it handle scale/errors?"*

### 1. Custom Application Protocol (Framing)
TCP is a stream-oriented protocol, meaning data arrives effectively as a continuous stream of bytes. There is no concept of "messages". To solve this, we implemented a **Length-Prefixed Protocol** in `network.c`:

*   **The Problem**: If we send two JSON objects `{"a":1}` and `{"b":2}` quickly, the receiver might read `{"a":1}{"b":2}` at once (coalescing) or `{"a":1` (fragmentation).
*   **Our Solution**:
    1.  Sender calculates length of JSON string (e.g., 20 bytes).
    2.  Sender converts 20 to Network Byte Order (Big Endian) via `htonl(20)`.
    3.  Sender writes these **4 bytes** first.
    4.  Sender writes the JSON body.
    *   **Receiver**: Reads exactly 4 bytes -> decodes length -> allocates buffer -> loops `recv()` until exactly 20 bytes are read.

### 2. Thread-Safe Priority Queue with Anti-Starvation
Our Task Queue (`queue.c`) isn't just a simple list. It has two advanced features:
*   **O(N) Priority Insertion**: When a task arrives, we traverse the linked list and insert it behind all tasks of equal or higher priority. This ensures high-priority tasks always skip the line.
*   **Anti-Starvation Mechanism**: In `qm_dequeue_by_priority`, we check how long low-priority tasks have been waiting. If a task has waited > `STARVATION_THRESHOLD_SEC` (60s), we dynamically boost its priority. This prevents low-priority tasks from being blocked forever by a flood of high-priority tasks.

### 3. Graceful Error Handling & Memory Management
*   **Zombie Process cleanup**: The Worker uses `waitpid()` with `WNOHANG` or synchronous `system()` calls to ensure no zombie processes are left consuming PID table entries.
*   **Memory Hygiene**: careful use of `malloc` in `recv_message`. Every allocation is paired with specific `free()` calls.
*   **Socket Reuse**: We use `setsockopt(SO_REUSEADDR)` to allow the server to restart immediately without waiting for the OS to release the port (TIME_WAIT state).

### 4. Distributed State Consistency
*   **Heartbeat Monitor**: Workers send a "heartbeat" every few seconds with CPU/RAM usage.
*   **Dead Node Detection**: The Coordinator's separate thread runs `check_worker_health`. If a worker hasn't pinged in 30 seconds, it is marked `OFFLINE`. Any task assigned to it is immediately re-queued (`TASK_FAILED` -> retry logic), ensuring fault tolerance.


