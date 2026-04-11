# Admin Node - Quick Start Guide

## Step 0: Setting up Python Environment (WSL/Ubuntu)

If you are running on WSL or Ubuntu, you might encounter `externally-managed-environment` errors. Follow these steps to set up a virtual environment:

```bash
# 1. Update package list
sudo apt update

# 2. Install python3-venv (if missing)
sudo apt install python3-venv

# 3. Create a virtual environment
python3 -m venv venv

# 4. Activate the virtual environment
source venv/bin/activate

# 5. Install dependencies
# Option A: Normal install
# This installs the official 'convex' python client
pip install -r requirements.txt

# Option B: If "externally-managed-environment" persists, use:
./venv/bin/pip install -r requirements.txt

# Option C (Only if A & B fail): Force install
# pip install -r requirements.txt --break-system-packages
```

**Important:** The `convex` package on PyPI is the official client. If you see import errors, ensure you are in the virtual environment where it was installed.

## Step 1: Setup

```bash
# Navigate to your project
cd ~/FOP-2026/Core

# Create admin folder
mkdir -p admin
cd admin

# Copy all Admin Node files here:
# - admin_node.py
# - test_simple.py
# - test_primes.py
# - setup_admin.sh

# Run setup
chmod +x setup_admin.sh
./setup_admin.sh
```

## Step 2: Start the Coordinator

In a **first terminal**:
```bash
cd ~/FOP-2026/Core/coordinator
./coordinator
```

You should see:
```
[BOOT] Listening on port 5000 (Admin) and port 5001 (Workers)
```

Leave this running!

## Step 3: Start the Admin Node

In a **second terminal**:
```bash
cd ~/FOP-2026/Core/admin
python3 admin_node.py
```

You should see:
```
╔══════════════════════════════════════════════════╗
║   Campus Distributed Computing System            ║
║   Admin Node  v1.0                               ║
╚══════════════════════════════════════════════════╝

[SUCCESS] Connected to coordinator

admin> 
```

## Step 4: Submit Your First Task

```bash
admin> submit test_simple.py
```

You'll see:
```
[INFO] Copied test_simple.py → /mnt/shared/tasks
[SUCCESS] Submitted task 1: test_simple.py (priority=2)
```

**Note:** The task will stay in "SUBMITTED" status until you connect a worker node.

## Step 5: Check Task Status

```bash
admin> list
```

Output:
```
════════════════════ Task List ════════════════════
ID     File                           Priority   Status       Time      
────────────────────────────────────────────────────────────────────────
1      test_simple.py                 2          SUBMITTED    —         
────────────────────────────────────────────────────────────────────────
```

## Step 6: Check System Status

```bash
admin> status
```

Output:
```
════════════ Coordinator Status ════════════
  Queue size:    1 tasks
  Worker count:  0 workers
═════════════════════════════════════════════
```

## What Happens When a Worker Connects?

Once you start a worker node (separate component), you'll see:

```
[SUCCESS] Task 1 COMPLETED by worker 1 in 3.24s

[Task 1 Output]
==================================================
Task execution started!
==================================================

Phase 1: Initialization...
Phase 2: Computing...
  Sum of 1-10000 = 50005000

Phase 3: Generating output...

==================================================
Task completed successfully!
==================================================
```

## Testing Without Workers

You can still:
- ✅ Submit tasks (they queue up)
- ✅ List tasks
- ✅ Check coordinator status
- ✅ Cancel tasks

But tasks won't execute until workers connect.

## Common Commands Summary

| Command | Description |
|---------|-------------|
| `submit <file> [priority]` | Submit a Python script |
| `list` | Show all tasks |
| `status` | Check coordinator status |
| `cancel <id>` | Cancel a queued task |
| `help` | Show help |
| `quit` | Exit |

## Example Session

```bash
admin> submit test_simple.py 2
[SUCCESS] Submitted task 1: test_simple.py (priority=2)

admin> submit test_primes.py 3
[SUCCESS] Submitted task 2: test_primes.py (priority=3)

admin> list
ID     File              Priority   Status
1      test_simple.py    2          SUBMITTED
2      test_primes.py    3          SUBMITTED

admin> status
Queue size:    2 tasks
Worker count:  0 workers

admin> cancel 1
[INFO] Sent cancellation request for task 1

admin> quit
```

## Troubleshooting

### "Failed to connect"
- The coordinator isn't running
- Start it: `cd ~/FOP-2026/Core/coordinator && ./coordinator`

### "Failed to copy file"
- Shared directories don't exist
- Run: `sudo mkdir -p /mnt/shared/{tasks,results} && sudo chmod 777 /mnt/shared/{tasks,results}`

### Tasks never complete
- No workers are connected
- This is expected until you deploy worker nodes

---

**You now have a fully functional Admin Node!** 🎉

It can submit tasks, track them, and receive results — it's just waiting for workers to execute them.
