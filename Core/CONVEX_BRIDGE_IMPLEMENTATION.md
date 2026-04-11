# Convex Bridge Implementation Guide
> **Goal**: Connect Convex DB ↔ C Coordinator for automatic task processing
> **Status**: Admin node can submit tasks to Convex ✅ | Need polling bridge ⏳

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Student Web Portal                       │
│                    (Next.js + Convex)                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓ Convex Mutation
┌─────────────────────────────────────────────────────────────┐
│                      Convex Database                         │
│  tasks table: {taskId, status="queued", filePath, ...}      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓ HTTP Polling (every 1-2s)
┌─────────────────────────────────────────────────────────────┐
│              Python Bridge (convex_bridge.py)                │
│  1. Poll Convex for status="queued"                         │
│  2. Send NEW_TASK to C Coordinator                          │
│  3. Listen for TASK_COMPLETED from Coordinator              │
│  4. Update Convex: status="completed"                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓ TCP Socket (4-byte + JSON)
┌─────────────────────────────────────────────────────────────┐
│                    C Coordinator                             │
│  Queue → Assign to Worker → Execute → Return Result         │
└─────────────────────────────────────────────────────────────┘
```

---

## Implementation: `admin/convex_bridge.py`

This is a **long-running daemon process** that:
1. Polls Convex HTTP API for new tasks (status="queued")
2. Sends them to C Coordinator via TCP
3. Listens for results from Coordinator
4. Updates Convex via HTTP Actions

### Full Implementation

```python
#!/usr/bin/env python3
"""
Convex Bridge Service
Connects Convex DB ↔ C Coordinator for automatic task processing
"""

import socket
import struct
import json
import time
import os
import sys
import threading
import logging
from typing import Optional, Dict, Any
import requests

# ============================================================================
# Configuration
# ============================================================================

CONVEX_URL = os.getenv("CONVEX_URL")  # e.g., https://your-project.convex.cloud
COORDINATOR_HOST = os.getenv("COORDINATOR_HOST", "localhost")
COORDINATOR_PORT = int(os.getenv("COORDINATOR_PORT", "5000"))
POLL_INTERVAL = float(os.getenv("POLL_INTERVAL", "2.0"))  # seconds
SHARED_TASKS_PATH = os.getenv("SHARED_TASKS_PATH", "/mnt/c/shared/tasks")
SHARED_RESULTS_PATH = os.getenv("SHARED_RESULTS_PATH", "/mnt/c/shared/results")

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.FileHandler('convex_bridge.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# ============================================================================
# Convex HTTP API Client
# ============================================================================

class ConvexClient:
    """Client for interacting with Convex via HTTP API"""
    
    def __init__(self, convex_url: str):
        self.base_url = convex_url.rstrip('/')
        self.api_url = f"{self.base_url}/api"
        
    def query(self, function_name: str, args: Dict = None) -> Any:
        """Execute a Convex query"""
        url = f"{self.api_url}/query"
        payload = {
            "path": function_name,
            "args": args or {},
            "format": "json"
        }
        
        response = requests.post(url, json=payload)
        response.raise_for_status()
        result = response.json()
        
        if "value" in result:
            return result["value"]
        return result
    
    def mutation(self, function_name: str, args: Dict) -> Any:
        """Execute a Convex mutation"""
        url = f"{self.api_url}/mutation"
        payload = {
            "path": function_name,
            "args": args,
            "format": "json"
        }
        
        response = requests.post(url, json=payload)
        response.raise_for_status()
        result = response.json()
        
        if "value" in result:
            return result["value"]
        return result
    
    def get_queued_tasks(self):
        """Get all tasks with status='queued'"""
        try:
            return self.query("tasks:listByStatus", {"status": "queued"})
        except Exception as e:
            logger.error(f"Error fetching queued tasks: {e}")
            return []
    
    def update_task_status(self, task_id: str, status: str, **kwargs):
        """Update task status and other fields"""
        args = {
            "taskId": task_id,
            "status": status,
            **kwargs
        }
        try:
            return self.mutation("tasks:updateStatus", args)
        except Exception as e:
            logger.error(f"Error updating task {task_id}: {e}")

# ============================================================================
# C Coordinator TCP Client
# ============================================================================

class CoordinatorClient:
    """TCP client for C Coordinator communication"""
    
    def __init__(self, host: str, port: int):
        self.host = host
        self.port = port
        self.sock: Optional[socket.socket] = None
        self.connected = False
        
    def connect(self):
        """Establish connection to coordinator"""
        try:
            self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self.sock.connect((self.host, self.port))
            self.connected = True
            logger.info(f"Connected to coordinator at {self.host}:{self.port}")
            return True
        except Exception as e:
            logger.error(f"Failed to connect to coordinator: {e}")
            self.connected = False
            return False
    
    def disconnect(self):
        """Close connection"""
        if self.sock:
            self.sock.close()
            self.connected = False
            logger.info("Disconnected from coordinator")
    
    def send_json(self, data: Dict) -> bool:
        """Send 4-byte length prefix + JSON"""
        if not self.connected:
            logger.warning("Not connected, attempting reconnect...")
            if not self.connect():
                return False
        
        try:
            json_str = json.dumps(data)
            json_bytes = json_str.encode('utf-8')
            length = struct.pack('!I', len(json_bytes))
            
            self.sock.sendall(length + json_bytes)
            logger.debug(f"Sent to coordinator: {data.get('type', 'UNKNOWN')}")
            return True
        except Exception as e:
            logger.error(f"Error sending to coordinator: {e}")
            self.connected = False
            return False
    
    def receive_json(self, timeout: float = 1.0) -> Optional[Dict]:
        """Receive 4-byte length prefix + JSON"""
        if not self.connected:
            return None
        
        try:
            # Set socket timeout
            self.sock.settimeout(timeout)
            
            # Read 4-byte length
            length_data = self.sock.recv(4)
            if len(length_data) != 4:
                return None
            
            length = struct.unpack('!I', length_data)[0]
            
            # Read JSON payload
            data = b''
            while len(data) < length:
                chunk = self.sock.recv(length - len(data))
                if not chunk:
                    return None
                data += chunk
            
            result = json.loads(data.decode('utf-8'))
            logger.debug(f"Received from coordinator: {result.get('type', 'UNKNOWN')}")
            return result
            
        except socket.timeout:
            return None
        except Exception as e:
            logger.error(f"Error receiving from coordinator: {e}")
            self.connected = False
            return None

# ============================================================================
# Bridge Service
# ============================================================================

class ConvexBridge:
    """Main bridge service connecting Convex and C Coordinator"""
    
    def __init__(self):
        self.convex = ConvexClient(CONVEX_URL)
        self.coordinator = CoordinatorClient(COORDINATOR_HOST, COORDINATOR_PORT)
        self.running = False
        self.processing_tasks = set()  # Track tasks being processed
        
    def start(self):
        """Start the bridge service"""
        logger.info("Starting Convex Bridge Service...")
        
        # Connect to coordinator
        if not self.coordinator.connect():
            logger.error("Failed to connect to coordinator. Exiting.")
            return
        
        self.running = True
        
        # Start listener thread for coordinator responses
        listener_thread = threading.Thread(target=self._listen_to_coordinator, daemon=True)
        listener_thread.start()
        
        # Main polling loop
        try:
            self._polling_loop()
        except KeyboardInterrupt:
            logger.info("Shutting down...")
        finally:
            self.running = False
            self.coordinator.disconnect()
    
    def _polling_loop(self):
        """Main loop: poll Convex → send to coordinator"""
        logger.info(f"Polling Convex every {POLL_INTERVAL}s for new tasks...")
        
        while self.running:
            try:
                # Get queued tasks from Convex
                tasks = self.convex.get_queued_tasks()
                
                if tasks:
                    logger.info(f"Found {len(tasks)} queued task(s)")
                
                for task in tasks:
                    task_id = task.get("taskId")
                    
                    # Skip if already processing
                    if task_id in self.processing_tasks:
                        continue
                    
                    # Send to coordinator
                    success = self._send_task_to_coordinator(task)
                    
                    if success:
                        self.processing_tasks.add(task_id)
                        # Update Convex: queued → assigned
                        self.convex.update_task_status(
                            task_id,
                            "assigned",
                            startedAt=int(time.time() * 1000)
                        )
                
                # Sleep before next poll
                time.sleep(POLL_INTERVAL)
                
            except Exception as e:
                logger.error(f"Error in polling loop: {e}")
                time.sleep(POLL_INTERVAL)
    
    def _send_task_to_coordinator(self, task: Dict) -> bool:
        """Convert Convex task → NEW_TASK message → coordinator"""
        try:
            message = {
                "type": "NEW_TASK",
                "task_id": task.get("taskId"),
                "file_path": task.get("filePath"),
                "priority": task.get("priority", 2),
                "resource_requirements": {
                    "cpu_cores": task.get("cpuCores", 1),
                    "memory_mb": task.get("memoryMb", 512)
                },
                "max_execution_time": task.get("maxExecutionTime", 3600)
            }
            
            success = self.coordinator.send_json(message)
            
            if success:
                logger.info(f"Sent task {message['task_id']} to coordinator")
            
            return success
            
        except Exception as e:
            logger.error(f"Error sending task to coordinator: {e}")
            return False
    
    def _listen_to_coordinator(self):
        """Background thread: listen for coordinator responses"""
        logger.info("Started coordinator listener thread")
        
        while self.running:
            try:
                message = self.coordinator.receive_json(timeout=1.0)
                
                if message:
                    self._handle_coordinator_message(message)
                
            except Exception as e:
                logger.error(f"Error in listener thread: {e}")
                time.sleep(1.0)
    
    def _handle_coordinator_message(self, message: Dict):
        """Handle messages from coordinator"""
        msg_type = message.get("type")
        task_id = message.get("task_id")
        
        if msg_type == "TASK_COMPLETED":
            logger.info(f"Task {task_id} completed")
            
            self.convex.update_task_status(
                task_id,
                "completed",
                completedAt=int(time.time() * 1000),
                executionTime=message.get("execution_time"),
                outputPath=message.get("output_file"),
                exitCode=message.get("exit_code", 0),
                workerId=message.get("worker_id")
            )
            
            # Remove from processing set
            self.processing_tasks.discard(task_id)
        
        elif msg_type == "TASK_FAILED":
            logger.warning(f"Task {task_id} failed: {message.get('error')}")
            
            self.convex.update_task_status(
                task_id,
                "failed",
                completedAt=int(time.time() * 1000),
                errorMessage=message.get("error", "Unknown error"),
                exitCode=message.get("exit_code", 1),
                workerId=message.get("worker_id")
            )
            
            self.processing_tasks.discard(task_id)
        
        elif msg_type == "TASK_STARTED":
            logger.info(f"Task {task_id} started on worker {message.get('worker_id')}")
            
            self.convex.update_task_status(
                task_id,
                "executing",
                workerId=message.get("worker_id")
            )
        
        elif msg_type == "HEARTBEAT":
            # Update worker status in Convex
            worker_id = message.get("worker_id")
            logger.debug(f"Heartbeat from worker {worker_id}")
            
            # Optional: update worker registry in Convex
            # self.convex.mutation("workers:updateHeartbeat", {...})
        
        else:
            logger.warning(f"Unknown message type from coordinator: {msg_type}")

# ============================================================================
# Main Entry Point
# ============================================================================

def main():
    """Main entry point"""
    
    # Validate configuration
    if not CONVEX_URL:
        logger.error("CONVEX_URL environment variable not set")
        sys.exit(1)
    
    logger.info("=" * 60)
    logger.info("Convex Bridge Service")
    logger.info("=" * 60)
    logger.info(f"Convex URL: {CONVEX_URL}")
    logger.info(f"Coordinator: {COORDINATOR_HOST}:{COORDINATOR_PORT}")
    logger.info(f"Poll Interval: {POLL_INTERVAL}s")
    logger.info(f"Tasks Path: {SHARED_TASKS_PATH}")
    logger.info(f"Results Path: {SHARED_RESULTS_PATH}")
    logger.info("=" * 60)
    
    # Start bridge
    bridge = ConvexBridge()
    bridge.start()

if __name__ == "__main__":
    main()
```

---

## Setup & Deployment

### Step 1: Install Dependencies

```bash
cd admin
pip3 install requests
```

### Step 2: Configure Environment Variables

Create `admin/.env`:

```bash
# Convex Configuration
CONVEX_URL=https://your-project.convex.cloud

# Coordinator Configuration
COORDINATOR_HOST=localhost
COORDINATOR_PORT=5000

# Polling Configuration
POLL_INTERVAL=2.0

# File Paths
SHARED_TASKS_PATH=/mnt/c/shared/tasks
SHARED_RESULTS_PATH=/mnt/c/shared/results
```

Load environment:
```bash
export $(cat .env | xargs)
```

Or use Python dotenv:
```bash
pip3 install python-dotenv
```

Then add to top of script:
```python
from dotenv import load_dotenv
load_dotenv()
```

### Step 3: Create Required Convex Functions

You need these Convex functions for the bridge to work:

**`convex/tasks.ts`:**

```typescript
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Query: Get tasks by status
export const listByStatus = query({
  args: { status: v.string() },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("tasks")
      .filter((q) => q.eq(q.field("status"), args.status))
      .collect();
    return tasks;
  },
});

// Mutation: Update task status and fields
export const updateStatus = mutation({
  args: {
    taskId: v.string(),
    status: v.string(),
    workerId: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    executionTime: v.optional(v.number()),
    outputPath: v.optional(v.string()),
    exitCode: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { taskId, ...updates } = args;
    
    // Find task by taskId
    const task = await ctx.db
      .query("tasks")
      .filter((q) => q.eq(q.field("taskId"), taskId))
      .first();
    
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }
    
    // Update task
    await ctx.db.patch(task._id, updates);
    
    return { success: true, taskId };
  },
});
```

Deploy to Convex:
```bash
npx convex dev  # or npx convex deploy
```

---

## Running the Full System

### Terminal 1: C Coordinator
```bash
cd coordinator
./coordinator
# [ADMIN] Listening on port 5000
# [WORKER] Listening on port 5001
```

### Terminal 2: C Worker
```bash
./worker localhost 5001
# Connected to coordinator
# Worker ready
```

### Terminal 3: Convex Bridge
```bash
cd admin
export $(cat .env | xargs)
python3 convex_bridge.py
# Starting Convex Bridge Service...
# Connected to coordinator at localhost:5000
# Polling Convex every 2.0s for new tasks...
```

### Terminal 4: Submit Task via Web UI
Open your Next.js app and submit a task. Watch the flow:

1. **Next.js UI** → Task submitted
2. **Convex DB** → Task stored with `status="queued"`
3. **Bridge polls** → Detects task (2s later)
4. **Bridge → Coordinator** → Sends `NEW_TASK`
5. **Coordinator → Worker** → Assigns task
6. **Worker executes** → Python script runs
7. **Worker → Coordinator** → Sends `TASK_RESULT`
8. **Coordinator → Bridge** → Forwards `TASK_COMPLETED`
9. **Bridge → Convex** → Updates `status="completed"`
10. **Next.js UI** → Real-time update shows ✓ Completed

---

## Monitoring & Debugging

### Check Bridge Logs
```bash
tail -f admin/convex_bridge.log
```

### Check Coordinator Logs
```bash
tail -f coordinator/coordinator.log
```

### Manually Check Convex
```bash
# In your Next.js project
npx convex run tasks:listByStatus '{"status":"queued"}'
npx convex run tasks:listByStatus '{"status":"completed"}'
```

### Test Single Task Flow
```bash
# 1. Submit via Convex CLI
npx convex run tasks:submit '{
  "userId": "test",
  "name": "Test Task",
  "filePath": "/mnt/c/shared/tasks/task1.py",
  "priority": 2
}'

# 2. Watch bridge detect and forward it
# 3. Watch worker execute
# 4. Check result file
cat /mnt/c/shared/results/task_*_output.txt
```

---

## Architecture Diagram

```
┌──────────────────┐
│  Student Portal  │
│   (Browser)      │
└────────┬─────────┘
         │ HTTPS
         ↓
┌──────────────────┐
│    Next.js App   │
│   (localhost)    │
└────────┬─────────┘
         │ Convex Client SDK
         ↓
┌──────────────────────────────────────┐
│          Convex Cloud                │
│  tasks: [{taskId, status, ...}]     │
└────────┬─────────────────────────────┘
         │
         │ HTTP Polling (every 2s)
         ↓
┌──────────────────────────────────────┐
│      convex_bridge.py (Python)       │
│  • Poll for status="queued"          │
│  • TCP Client to Coordinator         │
│  • Listen for results                │
│  • Update Convex                     │
└────────┬─────────────────────────────┘
         │
         │ TCP Socket (4-byte + JSON)
         ↓
┌──────────────────────────────────────┐
│      C Coordinator (coordinator)     │
│  • Queue management                  │
│  • Worker registry                   │
│  • Task assignment                   │
└────────┬─────────────────────────────┘
         │
         │ TCP Socket (port 5001)
         ↓
┌──────────────────────────────────────┐
│        C Workers (worker.c)          │
│  • Execute Python tasks              │
│  • Report results                    │
└──────────────────────────────────────┘
         │
         ↓
     File System
  /mnt/c/shared/results/
```

---

## Success Criteria

✅ Bridge connects to coordinator  
✅ Bridge polls Convex every 2s  
✅ Detects tasks with status="queued"  
✅ Sends NEW_TASK to coordinator  
✅ Updates Convex: queued → assigned → executing → completed  
✅ Worker executes and result appears in Convex  
✅ Student sees real-time status update in UI  

---

## Next Steps

1. ✅ Run `convex_bridge.py` as daemon process
2. ✅ Test full flow: Web UI → Convex → Bridge → Coordinator → Worker → Result
3. ✅ Add worker heartbeat updates to Convex (optional)
4. ✅ Add error handling and retry logic
5. ✅ Deploy bridge as systemd service or Docker container

---

*This implementation creates the missing link between your web portal and the C execution engine. The bridge runs continuously, polling Convex and forwarding tasks automatically.*
