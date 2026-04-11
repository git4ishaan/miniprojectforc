# Admin Node - Campus Distributed Computing System

Python-based Admin Node for submitting and monitoring computational tasks.

## Quick Start

### 1. Make sure the coordinator is running
```bash
cd ~/FOP-2026/Core/coordinator
./coordinator
```

### 2. Run the Admin Node
```bash
cd ~/FOP-2026/Core/admin
python3 admin_node.py
```

## Commands

### Submit a task
```
admin> submit /path/to/script.py [priority] [cpu] [mem] [time]
```

**Parameters:**
- `file`: Path to Python script (required)
- `priority`: 1=low, 2=normal, 3=high (default: 2)
- `cpu`: CPU cores (default: 1)
- `mem`: Memory in MB (default: 512)
- `time`: Max execution seconds (default: 3600)

**Examples:**
```
admin> submit ~/test.py
admin> submit ~/compute.py 3 2 1024 300
```

### List all tasks
```
admin> list
```

### Check system status
```
admin> status
```

### Cancel a task
```
admin> cancel 5
```

### Exit
```
admin> quit
```

## Sample Task Scripts

### test_simple.py
```python
#!/usr/bin/env python3
import time

print("Task started!")
time.sleep(2)
print("Hello from distributed worker!")
result = sum(range(1, 101))
print(f"Sum of 1-100 = {result}")
```

### test_compute.py
```python
#!/usr/bin/env python3
import time
import math

def is_prime(n):
    if n < 2:
        return False
    for i in range(2, int(math.sqrt(n)) + 1):
        if n % i == 0:
            return False
    return True

print("Computing primes up to 10000...")
primes = [n for n in range(2, 10000) if is_prime(n)]
print(f"Found {len(primes)} prime numbers")
print(f"First 10: {primes[:10]}")
print(f"Last 10: {primes[-10:]}")
```

## File Locations

- **Submitted tasks**: `/mnt/shared/tasks/`
- **Task results**: `/mnt/shared/results/`

## Troubleshooting

### "Failed to connect"
The coordinator isn't running. Start it first:
```bash
cd ~/FOP-2026/Core/coordinator
./coordinator
```

### "Failed to copy file"
Create the shared directories:
```bash
sudo mkdir -p /mnt/shared/tasks /mnt/shared/results
sudo chmod 777 /mnt/shared/tasks /mnt/shared/results
```

### Task stays in "SUBMITTED" status
No workers are connected. You need to start worker nodes to execute tasks.

## Architecture

```
[Admin Node] ──(port 5000)──> [Technical Overviewer]
                                      │
                                      │ (port 5001)
                                      ↓
                               [Worker Stations]
```

The Admin Node sends tasks to the coordinator, which queues them and dispatches to available workers. Results are sent back through the same path.
