#!/usr/bin/env python3
"""
admin_node.py
Campus Distributed Computing System - Admin Node

Connects to Technical Overviewer on port 5000.
Allows submission of computational tasks and displays results.
"""

import socket
import struct
import json
import threading
import time
import os
import sys
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configuration
COORDINATOR_HOST = os.getenv("COORDINATOR_HOST", "127.0.0.1")
COORDINATOR_PORT = int(os.getenv("COORDINATOR_PORT", 5000))
SHARED_TASKS_DIR = "/mnt/shared/tasks"
SHARED_RESULTS_DIR = "/mnt/shared/results"

# Convex Integration (Placeholders)
# In future, these will be loaded from .env via python-dotenv
CONVEX_URL = os.getenv("CONVEX_URL")
CONVEX_DEPLOY_KEY = os.getenv("CONVEX_DEPLOY_KEY")

# Task tracking
tasks = {}
task_id_counter = 1
lock = threading.Lock()

# Initialize Convex Client
# pip install convex
from convex import ConvexClient

# The client is initialized here, but we wrap it in a try-except block 
# in case the package isn't installed yet or env vars are missing.
convex_client = None
if CONVEX_URL:
    try:
        convex_client = ConvexClient(CONVEX_URL)
        # If using a deploy key for auth (prod/cloud), you might need:
        # convex_client = ConvexClient(CONVEX_URL, secret=CONVEX_DEPLOY_KEY)
    except Exception as e:
        print(f"Warning: Failed to initialize Convex client: {e}")


class Colors:
    """ANSI color codes for terminal output"""
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    RESET = '\033[0m'
    BOLD = '\033[1m'


def send_message(sock, data):
    """Send a JSON message with 4-byte length prefix"""
    payload = json.dumps(data).encode('utf-8')
    length = struct.pack('>I', len(payload))
    sock.sendall(length + payload)


def recv_message(sock):
    """Receive a framed JSON message"""
    try:
        # Read 4-byte length header
        raw_len = sock.recv(4)
        if not raw_len or len(raw_len) < 4:
            return None
        
        msg_len = struct.unpack('>I', raw_len)[0]
        
        # Read payload
        chunks = []
        received = 0
        while received < msg_len:
            chunk = sock.recv(min(msg_len - received, 4096))
            if not chunk:
                return None
            chunks.append(chunk)
            received += len(chunk)
        
        payload = b''.join(chunks)
        return json.loads(payload.decode('utf-8'))
    
    except Exception as e:
        print(f"{Colors.RED}[ERROR] recv_message: {e}{Colors.RESET}")
        return None


def log(level, message):
    """Print formatted log message"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    color = Colors.RESET
    if level == "INFO":
        color = Colors.CYAN
    elif level == "SUCCESS":
        color = Colors.GREEN
    elif level == "WARN":
        color = Colors.YELLOW
    elif level == "ERROR":
        color = Colors.RED
    
    print(f"[{timestamp}] {color}[{level}]{Colors.RESET} {message}")


def listen_for_responses(sock):
    """Background thread: listens for coordinator responses"""
    while True:
        try:
            msg = recv_message(sock)
            if not msg:
                log("ERROR", "Lost connection to coordinator")
                os._exit(1)
            
            msg_type = msg.get("type", "")
            
            if msg_type == "TASK_COMPLETED":
                handle_task_completed(msg)
            
            elif msg_type == "TASK_FAILED":
                handle_task_failed(msg)
            
            elif msg_type == "STATUS_RESPONSE":
                handle_status_response(msg)
            
            else:
                log("WARN", f"Unknown message type: {msg_type}")
        
        except Exception as e:
            log("ERROR", f"Listener thread error: {e}")
            break



def handle_task_completed(msg):
    """Process TASK_COMPLETED message from coordinator"""
    task_id = msg.get("task_id")
    worker_id = msg.get("worker_id")
    exec_time = msg.get("execution_time", 0.0)
    output_file = msg.get("output_file", "")
    
    with lock:
        if task_id in tasks:
            tasks[task_id]["status"] = "COMPLETED"
            tasks[task_id]["worker_id"] = worker_id
            tasks[task_id]["execution_time"] = exec_time
            tasks[task_id]["output_file"] = output_file
            tasks[task_id]["completed_at"] = time.time()
    
    log("SUCCESS", f"Task {task_id} COMPLETED by worker {worker_id} in {exec_time:.2f}s")
    
    # Display output if it exists
    if output_file and os.path.exists(output_file):
        try:
            with open(output_file, 'r') as f:
                output = f.read().strip()
            if output:
                print(f"{Colors.BOLD}[Task {task_id} Output]{Colors.RESET}")
                print(f"{Colors.GREEN}{output}{Colors.RESET}\n")
        except Exception as e:
            log("WARN", f"Could not read output file: {e}")


def handle_task_failed(msg):
    """Process TASK_FAILED message from coordinator"""
    task_id = msg.get("task_id")
    reason = msg.get("reason", "unknown")
    
    with lock:
        if task_id in tasks:
            tasks[task_id]["status"] = "FAILED"
            tasks[task_id]["failure_reason"] = reason
            tasks[task_id]["completed_at"] = time.time()
    
    log("ERROR", f"Task {task_id} FAILED: {reason}")


def handle_status_response(msg):
    """Process STATUS_RESPONSE from coordinator"""
    queue_size = msg.get("queue_size", 0)
    worker_count = msg.get("worker_count", 0)
    
    print(f"\n{Colors.BOLD}════════════ Coordinator Status ════════════{Colors.RESET}")
    print(f"  Queue size:    {queue_size} tasks")
    print(f"  Worker count:  {worker_count} workers")
    print(f"{Colors.BOLD}═════════════════════════════════════════════{Colors.RESET}\n")


def submit_task(sock, file_path, priority=2, cpu_cores=1, memory_mb=512, max_time=3600):
    """Submit a new task to the coordinator"""
    global task_id_counter
    
    # Validate file exists
    if not os.path.exists(file_path):
        log("ERROR", f"File not found: {file_path}")
        return None
    
    # Copy file to shared directory
    filename = os.path.basename(file_path)
    shared_path = os.path.join(SHARED_TASKS_DIR, filename)
    
    try:
        # Ensure shared directory exists
        os.makedirs(SHARED_TASKS_DIR, exist_ok=True)
        
        # Copy file
        import shutil
        shutil.copy(file_path, shared_path)
        log("INFO", f"Copied {filename} → {SHARED_TASKS_DIR}")
    except Exception as e:
        log("ERROR", f"Failed to copy file: {e}")
        return None
    
    with lock:
        task_id = task_id_counter
        task_id_counter += 1
    
    # Build NEW_TASK message
    msg = {
        "type": "NEW_TASK",
        "task_id": task_id,
        "file_path": shared_path,
        "priority": priority,
        "max_execution_time": max_time,
        "resource_requirements": {
            "cpu_cores": cpu_cores,
            "memory_mb": memory_mb
        }
    }
    
    try:
        send_message(sock, msg)
        
        # Track task
        with lock:
            tasks[task_id] = {
                "file_path": file_path,
                "shared_path": shared_path,
                "priority": priority,
                "status": "SUBMITTED",
                "submitted_at": time.time(),
                "cpu_cores": cpu_cores,
                "memory_mb": memory_mb
            }
        
        
        log("SUCCESS", f"Submitted task {task_id}: {filename} (priority={priority})")
        
        # Sync to Convex (create task record)
        if convex_client:
            try:
                # Based on validator error:
                # Validator: v.object({cpuCores: v.float64(), filePath: v.string(), maxExecutionTime: v.float64(), memoryMb: v.float64(), name: v.string(), priority: v.float64(), type: v.string(), userId: v.optional(v.string())})
                convex_client.mutation("tasks:submit", {
                    "name": filename,
                    "type": "script", # Default
                    "priority": float(priority), # Ensure float
                    "filePath": shared_path,
                    "userId": "admin-cli", # Placeholder user
                    "cpuCores": float(cpu_cores),
                    "memoryMb": float(memory_mb),
                    "maxExecutionTime": float(max_time)
                })
            except Exception as e:
                log("WARN", f"Failed to create task in Convex: {e}")

        return task_id
    
    except Exception as e:
        log("ERROR", f"Failed to send task: {e}")
        return None


def request_status(sock):
    """Request status from coordinator"""
    try:
        send_message(sock, {"type": "STATUS_REQUEST"})
    except Exception as e:
        log("ERROR", f"Failed to request status: {e}")


def cancel_task(sock, task_id):
    """Request cancellation of a queued task"""
    try:
        send_message(sock, {"type": "CANCEL_TASK", "task_id": task_id})
        log("INFO", f"Sent cancellation request for task {task_id}")
    except Exception as e:
        log("ERROR", f"Failed to cancel task: {e}")


def list_tasks():
    """Display all tracked tasks"""
    with lock:
        if not tasks:
            print(f"\n{Colors.YELLOW}No tasks submitted yet.{Colors.RESET}\n")
            return
        
        print(f"\n{Colors.BOLD}════════════════════ Task List ════════════════════{Colors.RESET}")
        print(f"{'ID':<6} {'File':<30} {'Priority':<10} {'Status':<12} {'Time':<10}")
        print(f"{Colors.BOLD}{'─'*72}{Colors.RESET}")
        
        for tid, info in sorted(tasks.items()):
            filename = os.path.basename(info['file_path'])
            status = info['status']
            
            # Color code status
            if status == "COMPLETED":
                status = f"{Colors.GREEN}{status}{Colors.RESET}"
            elif status == "FAILED":
                status = f"{Colors.RED}{status}{Colors.RESET}"
            elif status == "SUBMITTED":
                status = f"{Colors.YELLOW}{status}{Colors.RESET}"
            
            exec_time = info.get('execution_time', 0.0)
            time_str = f"{exec_time:.2f}s" if exec_time > 0 else "—"
            
            print(f"{tid:<6} {filename:<30} {info['priority']:<10} {status:<22} {time_str:<10}")
        
        print(f"{Colors.BOLD}{'─'*72}{Colors.RESET}\n")


def print_banner():
    """Print startup banner"""
    print(f"""
{Colors.BOLD}{Colors.CYAN}╔══════════════════════════════════════════════════╗
║   Campus Distributed Computing System            ║
║   Admin Node  v1.0                               ║
╚══════════════════════════════════════════════════╝{Colors.RESET}
""")


def print_help():
    """Print command help"""
    print(f"""
{Colors.BOLD}Available Commands:{Colors.RESET}

  {Colors.GREEN}submit <file> [priority] [cpu] [mem] [time]{Colors.RESET}
      Submit a task for execution
      - file:     Path to Python script (required)
      - priority: 1=low, 2=normal, 3=high (default: 2)
      - cpu:      CPU cores required (default: 1)
      - mem:      Memory in MB (default: 512)
      - time:     Max execution time in seconds (default: 3600)
      
      Example: submit ~/script.py 3 2 1024 300

  {Colors.GREEN}list{Colors.RESET}
      Show all submitted tasks and their status

  {Colors.GREEN}status{Colors.RESET}
      Request system status from coordinator

  {Colors.GREEN}cancel <task_id>{Colors.RESET}
      Cancel a queued task

  {Colors.GREEN}help{Colors.RESET}
      Show this help message

  {Colors.GREEN}quit{Colors.RESET}
      Exit the Admin Node
""")


def interactive_mode(sock):
    """Run interactive CLI"""
    print_help()
    
    while True:
        try:
            cmd = input(f"{Colors.BOLD}admin> {Colors.RESET}").strip()
            
            if not cmd:
                continue
            
            parts = cmd.split()
            action = parts[0].lower()
            
            if action == "submit" and len(parts) >= 2:
                file_path = parts[1]
                priority = int(parts[2]) if len(parts) > 2 else 2
                cpu_cores = int(parts[3]) if len(parts) > 3 else 1
                memory_mb = int(parts[4]) if len(parts) > 4 else 512
                max_time = int(parts[5]) if len(parts) > 5 else 3600
                
                submit_task(sock, file_path, priority, cpu_cores, memory_mb, max_time)
            
            elif action == "list":
                list_tasks()
            
            elif action == "status":
                request_status(sock)
            
            elif action == "cancel" and len(parts) >= 2:
                task_id = int(parts[1])
                cancel_task(sock, task_id)
            
            elif action == "help":
                print_help()
            
            elif action in ["quit", "exit", "q"]:
                log("INFO", "Shutting down...")
                break
            
            else:
                print(f"{Colors.RED}Unknown command. Type 'help' for usage.{Colors.RESET}")
        
        except KeyboardInterrupt:
            print("\n")
            log("INFO", "Shutting down...")
            break
        except Exception as e:
            log("ERROR", f"Command error: {e}")


def main():
    """Main entry point"""
    print_banner()
    
    # Create shared directories
    try:
        os.makedirs(SHARED_TASKS_DIR, exist_ok=True)
        os.makedirs(SHARED_RESULTS_DIR, exist_ok=True)
    except Exception as e:
        log("ERROR", f"Failed to create shared directories: {e}")
        log("WARN", "You may need to run: sudo mkdir -p /mnt/shared/tasks /mnt/shared/results")
        log("WARN", "                     sudo chmod 777 /mnt/shared/tasks /mnt/shared/results")
    
    # Connect to coordinator
    log("INFO", f"Connecting to coordinator at {COORDINATOR_HOST}:{COORDINATOR_PORT}...")
    
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.connect((COORDINATOR_HOST, COORDINATOR_PORT))
        log("SUCCESS", "Connected to coordinator")
    except Exception as e:
        log("ERROR", f"Failed to connect: {e}")
        log("ERROR", "Make sure the coordinator is running (./coordinator)")
        return 1
    
    # Start listener thread
    listener = threading.Thread(target=listen_for_responses, args=(sock,), daemon=True)
    listener.start()

    # NOTE: Convex polling is handled by convex_bridge.py (run separately)
    
    # Run interactive mode
    interactive_mode(sock)
    
    sock.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
