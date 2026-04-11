# Campus Compute Core - Quick Start Guide

This guide explains how to set up the **Coordinator**, **Workers**, and **Admin/Convex Bridge** on different devices.

## 1. Prerequisites
- **All Devices**: Python 3.8+, GCC (C Compiler), Make.
- **Network**: All devices must be on the same LAN (Wi-Fi/Ethernet).
- **Windows Users**: Must use **WSL2** (Ubuntu) for running C code.

---

## 2. Coordinator Setup (The Hub)
**Device**: Primary Machine (e.g., Windows Laptop running WSL)

### A. Compile
1. Open WSL terminal.
2. Navigate to the directory:
   ```bash
   cd ~/FOP-2026/Core/coordinator
   ```
3. Compile the code:
   ```bash
   make
   ```

### B. Find IPv4 Address (Windows Host)
1. Open **PowerShell** (not WSL).
2. Run:
   ```powershell
   ipconfig
   ```
3. Note the **IPv4 Address** of your Wi-Fi adapter (e.g., `192.168.1.15`). **Do not use the WSL IP.**

### C. Port Forwarding (CRITICAL for Windows/WSL)
You must forward external traffic from Windows to WSL.
1. Open **PowerShell as Administrator**.
2. Run the following commands (replace `<WSL_IP>` with your WSL IP address, found via `hostname -I` inside WSL):
   ```powershell
   netsh interface portproxy add v4tov4 listenport=5000 listenaddress=0.0.0.0 connectport=5000 connectaddress=<WSL_IP>
   netsh interface portproxy add v4tov4 listenport=5001 listenaddress=0.0.0.0 connectport=5001 connectaddress=<WSL_IP>
   ```
   *Note: Port 5000 is for Admin/Clients. Port 5001 is for Workers.*

### D. Run Coordinator
Back in WSL:
```bash
./coordinator
```
*Leave this terminal open.*

---

## 3. Worker Setup (Compute Nodes)
**Device**: Any other machine (Laptop, Raspberry Pi) or same machine.

### A. Compile
1. Navigate to the worker directory:
   ```bash
   cd ~/FOP-2026/Core/worker
   ```
2. Compile:
   ```bash
   make
   ```

### B. Connect to Coordinator
Run the worker, connecting to the **Coordinator's Windows IPv4 Address** (from Step 2B) on port **5001**:

```bash
# Syntax: ./worker <COORDINATOR_IP> <PORT>
./worker 192.168.1.15 5001
```

You should see: `Connected to coordinator at 192.168.1.15:5001`

---

## 4. Admin / Convex Bridge Setup
**Device**: Any machine (usually runs alongside Coordinator).

### A. Setup Environment
1. Navigate to admin directory:
   ```bash
   cd ~/FOP-2026/Core/admin
   ```
2. Create virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### B. Configure Variables (.env)
1. Create a `.env` file in `FOP-2026/Core/admin/`:
   ```bash
   nano .env
   ```
2. Add the following content:
   ```ini
   # Convex URL (from your Convex Dashboard)
   CONVEX_URL="https://your-deployment-name.convex.cloud"
   
   # Coordinator IP (IPv4 from Step 2B, or localhost if on same machine/WSL)
   # If running in WSL and Coordinator is also in WSL, use: 127.0.0.1
   COORDINATOR_HOST=127.0.0.1
   COORDINATOR_PORT=5000
   ```

### C. Run the Bridge
```bash
python convex_bridge.py
```

This will:
1. Listen to the Convex database for new tasks.
2. Forward them to the C Coordinator via TCP (Port 5000).
3. Update Convex with task status.
