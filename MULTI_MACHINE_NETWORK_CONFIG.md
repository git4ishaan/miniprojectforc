# Multi-Machine Network Configuration Guide

## Problem
Bridge trying to connect to `127.0.0.1:5000` (localhost), but coordinator is on a different machine.

## Solution

### Step 1: Find Coordinator's IP Address

**On the coordinator machine (Windows/WSL2):**

```bash
# In WSL2
hostname -I
# Example output: 172.20.10.5 192.168.1.100

# Or on Windows
ipconfig
# Look for "IPv4 Address" under your WiFi adapter
# Example: 192.168.1.100
```

Use the **192.168.x.x** or **10.x.x.x** address (your local network IP).

> [!WARNING]
> **DO NOT use the WSL IP (usually 172.x.x.x)!**
> The IP address `172.17.x.x` to `172.31.x.x` is likely connection-local to the WSL instance and **cannot be reached from other machines**.
> You MUST use the Windows LAN IP (WiFi/Ethernet).
> 
> If your Coordinator is running INSIDE WSL, you must set up **Port Forwarding** on the Coordinator machine for BOTH ports (5000 for Admin, 5001 for Workers):
> `netsh interface portproxy add v4tov4 listenport=5000 listenaddress=0.0.0.0 connectport=5000 connectaddress=<WSL_IP>`
> `netsh interface portproxy add v4tov4 listenport=5001 listenaddress=0.0.0.0 connectport=5001 connectaddress=<WSL_IP>`


---

### Step 2: Update Bridge Configuration

**Option A: Environment Variable (Recommended)**

On the bridge machine, set the coordinator IP:

```bash
cd admin

# Create/edit .env file
cat > .env << EOF
CONVEX_URL=https://incredible-basilisk-899.eu-west-1.convex.cloud
COORDINATOR_HOST=192.168.1.100  # ← Replace with actual coordinator IP
COORDINATOR_PORT=5000
POLL_INTERVAL=2.0
EOF

# Load and run
export $(cat .env | xargs)
python3 convex_bridge.py
```

**Option B: Command Line Argument**

```bash
COORDINATOR_HOST=192.168.1.100 python3 convex_bridge.py
```

---

### Step 3: Verify Coordinator is Listening

On the **coordinator machine**:

```bash
# Check if coordinator is running and listening
netstat -tulpn | grep 5000

# Or
ss -tulpn | grep 5000

# Expected output:
# tcp  0  0  0.0.0.0:5000  0.0.0.0:*  LISTEN  1234/coordinator
```

If not showing `0.0.0.0:5000`, the coordinator might be binding to localhost only.

---

### Step 4: Ensure Coordinator Binds to All Interfaces

**In `coordinator/src/network_admin.c`:**

Check the bind address:

```c
void* admin_socket_server(void *arg) {
    // ...
    
    server_addr.sin_family = AF_INET;
    server_addr.sin_addr.s_addr = INADDR_ANY;  // ← This allows all IPs
    // NOT inet_addr("127.0.0.1") ← This only allows localhost
    server_addr.sin_port = htons(ADMIN_PORT);
    
    // ...
}
```

Make sure it's `INADDR_ANY`, not `127.0.0.1`.

---

### Step 5: Check Firewall (Windows)

**On coordinator machine (Windows):**

```powershell
# Allow port 5000 through Windows Firewall
New-NetFirewallRule -DisplayName "Coordinator Admin Port" -Direction Inbound -LocalPort 5000 -Protocol TCP -Action Allow

# Allow port 5001 for workers
New-NetFirewallRule -DisplayName "Coordinator Worker Port" -Direction Inbound -LocalPort 5001 -Protocol TCP -Action Allow
```

**Or use GUI:**
1. Windows Defender Firewall → Advanced Settings
2. Inbound Rules → New Rule
3. Port → TCP → Specific ports: 5000, 5001
4. Allow the connection

---

### Step 6: Test Connection

**From bridge machine:**

```bash
# Test if coordinator port is reachable
nc -zv 192.168.1.100 5000

# Or
telnet 192.168.1.100 5000

# Expected: Connection successful
```

If this fails, check:
- ✅ Coordinator is running
- ✅ Firewall allows port 5000
- ✅ Both machines on same network/WiFi

---

## Full Deployment: 3 Machines

### Machine 1: Coordinator (Windows/WSL2)
```bash
# Find IP
hostname -I  # e.g., 192.168.1.100

# Run coordinator
cd coordinator
./coordinator

# Expected:
# [ADMIN] Listening on port 5000
# [WORKER] Listening on port 5001
```

### Machine 2: Bridge + Next.js (Windows/WSL2 or macOS)
```bash
# Set coordinator IP
export COORDINATOR_HOST=192.168.1.100

# Run bridge
cd admin
python3 convex_bridge.py

# Expected:
# [INFO] Connected to coordinator at 192.168.1.100:5000

# Run Next.js (separate terminal)
npm run dev
```

### Machine 3: Worker (Windows/WSL2 or macOS)
```bash
# Run worker pointing to coordinator IP
cd worker
./worker 192.168.1.100 5001

# Expected:
# Connected to coordinator at 192.168.1.100:5001
# Sent REGISTER
```

---

## Network Diagram

```
┌──────────────────────────────┐
│  Machine 1: Coordinator      │
│  IP: 192.168.1.100           │
│  Ports: 5000 (admin)         │
│         5001 (workers)       │
└────────┬──────────────┬──────┘
         │              │
         │ Port 5000    │ Port 5001
         │              │
         ↓              ↓
┌────────────────┐  ┌──────────────┐
│  Machine 2     │  │  Machine 3   │
│  Bridge +      │  │  Worker      │
│  Next.js       │  │              │
└────────────────┘  └──────────────┘
```

---

## Troubleshooting

### Error: Connection refused
**Cause**: Coordinator not running or wrong IP
**Fix**: 
```bash
# Verify coordinator is running
ps aux | grep coordinator

# Check if listening
netstat -tulpn | grep 5000
```

### Error: No route to host
**Cause**: Firewall blocking or wrong network
**Fix**: 
- Both machines must be on same WiFi/network
- Check firewall rules

### Error: Connection timeout
**Cause**: Firewall or coordinator binding to localhost
**Fix**:
- Check firewall (Step 5)
- Verify `INADDR_ANY` in coordinator code

---

## Quick Test Checklist

On **coordinator machine**:
```bash
# 1. Get IP
hostname -I

# 2. Start coordinator
./coordinator

# 3. Verify listening
netstat -tulpn | grep 5000
```

On **bridge machine**:
```bash
# 1. Test connectivity
nc -zv <coordinator-ip> 5000

# 2. Set IP
export COORDINATOR_HOST=<coordinator-ip>

# 3. Run bridge
python3 convex_bridge.py
```

On **worker machine**:
```bash
# Run worker
./worker <coordinator-ip> 5001
```

---

## Single Machine Testing

If all on one machine for now:

```bash
# Use localhost everywhere
export COORDINATOR_HOST=localhost

# Terminal 1: Coordinator
./coordinator

# Terminal 2: Worker
./worker localhost 5001

# Terminal 3: Bridge
python3 convex_bridge.py

# Terminal 4: Next.js
npm run dev
```

---

## Expected Bridge Output (Success)

```
2026-02-19 07:15:37,265 [INFO] Coordinator: 192.168.1.100:5000
2026-02-19 07:15:37,273 [INFO] Connected to coordinator at 192.168.1.100:5000
2026-02-19 07:15:37,274 [INFO] Started coordinator listener thread
2026-02-19 07:15:37,274 [INFO] Polling Convex every 2.0s for new tasks...
```

No more "Connection refused" errors! 🎉