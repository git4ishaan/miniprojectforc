#!/usr/bin/env python3
"""
Convex Bridge Service
Connects Convex DB <-> C Coordinator for automatic task processing.
Uses the official 'convex' Python client.
"""

import socket
import struct
import json
import time
import os
import sys
import threading
import logging
import tempfile
import requests
from typing import Optional, Dict, Any, List
from dotenv import load_dotenv

# Load environment variables (override=True ensures .env values take priority)
_env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
load_dotenv(_env_path, override=True)

# ============================================================================
# Configuration
# ============================================================================

CONVEX_URL = os.getenv("CONVEX_URL")
COORDINATOR_HOST = os.getenv("COORDINATOR_HOST", "127.0.0.1")
COORDINATOR_PORT = int(os.getenv("COORDINATOR_PORT", 5000))
POLL_INTERVAL = float(os.getenv("POLL_INTERVAL", 2.0))
SHARED_TASKS_DIR = os.getenv("SHARED_TASKS_DIR", "/mnt/shared/tasks")
COORDINATOR_ID = os.getenv("COORDINATOR_ID", "coord_default")
COORDINATOR_NAME = os.getenv("COORDINATOR_NAME", "Default Lab")
COORDINATOR_USER_ID = os.getenv("COORDINATOR_USER_ID")

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# Import Convex Client
try:
    from convex import ConvexClient
except ImportError:
    logger.error("Failed to import 'convex'. Please run: pip install convex")
    sys.exit(1)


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
        self.lock = threading.Lock()
        
    def connect(self):
        """Establish connection to coordinator"""
        with self.lock:
            if self.connected:
                return True
                
            try:
                self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                self.sock.settimeout(2.0) # Faster timeout for initial check
                self.sock.connect((self.host, self.port))
                self.sock.settimeout(None) # Back to blocking
                self.connected = True
                logger.info(f"Successfully connected to C Coordinator at {self.host}:{self.port}")
                return True
            except Exception as e:
                logger.warning(f"Connection attempt to C Coordinator failed: {e}")
                self.connected = False
                return False
    
    def disconnect(self):
        """Close connection"""
        with self.lock:
            if self.sock:
                try:
                    self.sock.close()
                except:
                    pass
                self.sock = None
            self.connected = False
            logger.info("Disconnected from coordinator")
    
    def send_json(self, data: Dict) -> bool:
        """Send 4-byte length prefix + JSON"""
        if not self.connected:
            if not self.connect():
                return False
        
        try:
            json_str = json.dumps(data)
            json_bytes = json_str.encode('utf-8')
            length = struct.pack('>I', len(json_bytes)) # Big-endian unsigned int
            
            with self.lock:
                self.sock.sendall(length + json_bytes)
            
            logger.debug(f"Sent to coordinator: {data.get('type', 'UNKNOWN')} (Task {data.get('task_id', '?')})")
            return True
        except Exception as e:
            logger.error(f"Error sending to coordinator: {e}")
            self.disconnect()
            return False
    
    def receive_json(self) -> Optional[Dict]:
        """Receive 4-byte length prefix + JSON (Blocking)"""
        if not self.connected:
            return None
        
        try:
            # We don't lock here to allow full-duplex with send.
            # But ensure only one thread calls receive.
            
            # But ensure only one thread calls receive.
            
            # Read 4-byte length
            length_data = self._recv_all(4)
            if not length_data or len(length_data) < 4:
                return None
            
            length = struct.unpack("!I", length_data)[0] # Changed to !I for network byte order
            
            # Read JSON payload
            data = self._recv_all(length)
            
            if not data:
                return None
                
            result = json.loads(data.decode('utf-8'))
            logger.debug(f"Received raw msg: {result}")
            return result
            
        except Exception as e:
            logger.error(f"Error receiving from coordinator: {e}")
            self.disconnect()
            return None

    def _recv_all(self, n):
        """Helper to receive exactly n bytes"""
        data = b''
        while len(data) < n:
            try:
                # Use a temporary variable for the chunk to satisfy type checker
                chunk = self.sock.recv(n - len(data))
                if not chunk:
                    return None
                data = data + chunk
            except Exception:
                 return None
        return data

# ============================================================================
# Bridge Service
# ============================================================================

class ConvexBridge:
    """Main bridge service connecting Convex and C Coordinator"""
    
    def __init__(self):
        if not CONVEX_URL:
            logger.error("CONVEX_URL not set in environment")
            sys.exit(1)
            
        self.convex = ConvexClient(CONVEX_URL)
        self.coordinator = CoordinatorClient(COORDINATOR_HOST, COORDINATOR_PORT)
        self.running = False
        self.processing_tasks = set()  # Track tasks being processed (by backend ID)
        self.temp_dir = tempfile.mkdtemp(prefix="convex_bridge_")
        self.worker_cache: Dict[int, Dict[str, Any]] = {}  # Cache for worker state {worker_id: {'status': str, 'last_update': float}}
        logger.info(f"Using temp dir: {self.temp_dir}")
        
    def start(self):
        """Start the bridge service"""
        logger.info("Starting Convex Bridge Service...")
        
        # Connect to coordinator
        if not self.coordinator.connect():
            logger.error("Could not connect to coordinator. Bridge will retry connecting when needed.")
        
        # Register this coordinator in Convex
        self._register_coordinator()
        
        self.running = True
        
        # Start listener thread for coordinator responses
        listener_thread = threading.Thread(target=self._listen_to_coordinator, daemon=True)
        listener_thread.start()
        
        # Start heartbeat thread
        heartbeat_thread = threading.Thread(target=self._heartbeat_loop, daemon=True)
        heartbeat_thread.start()
        
        # Main polling loop
        try:
            self._polling_loop()
        except KeyboardInterrupt:
            logger.info("Shutting down...")
        finally:
            self.running = False
            self._mark_coordinator_offline()
            self.coordinator.disconnect()
    
    def _register_coordinator(self):
        """Register this coordinator instance in Convex"""
        try:
            params = {
                "coordinatorId": COORDINATOR_ID,
                "name": COORDINATOR_NAME,
                "host": COORDINATOR_HOST,
                "port": COORDINATOR_PORT,
            }
            if COORDINATOR_USER_ID:
                params["userId"] = COORDINATOR_USER_ID
                
            self.convex.mutation("coordinators:register", params)
            logger.info(f"Registered coordinator '{COORDINATOR_NAME}' (ID: {COORDINATOR_ID}) in Convex")
            if COORDINATOR_USER_ID:
                logger.info(f"Coordinator owned by user: {COORDINATOR_USER_ID}")
        except Exception as e:
            logger.error(f"Failed to register coordinator in Convex: {e}")
    
    def _mark_coordinator_offline(self):
        """Mark this coordinator as offline in Convex"""
        try:
            self.convex.mutation("coordinators:markOffline", {
                "coordinatorId": COORDINATOR_ID,
            })
            logger.info(f"Marked coordinator '{COORDINATOR_ID}' as offline")
        except Exception as e:
            logger.error(f"Failed to mark coordinator offline: {e}")
    
    def _heartbeat_loop(self):
        """Periodically send heartbeat to Convex"""
        while self.running:
            try:
                worker_count = len(self.worker_cache)
                self.convex.mutation("coordinators:updateHeartbeat", {
                    "coordinatorId": COORDINATOR_ID,
                    "workerCount": worker_count,
                })
            except Exception as e:
                logger.debug(f"Heartbeat failed: {e}")
            time.sleep(30)  # Send heartbeat every 30 seconds
    
    # _extract_numeric_id removed as Coordinator now supports string IDs

    
    def download_file(self, storage_id: str, suffix: str = ".py") -> Optional[str]:
        """Download file from Convex storage to temp file"""
        try:
            # 1. Get URL
            url = self.convex.query("files:getUrl", {"storageId": storage_id})
            if not url:
                logger.error(f"Could not get URL for storageId: {storage_id}")
                return None
                
            # 2. Download
            response = requests.get(url, stream=True)
            response.raise_for_status()
            
            # 3. Save to temp file
            # Create a unique filename based on storage_id or random
            local_filename = os.path.join(self.temp_dir, f"{storage_id}{suffix}")
            
            with open(local_filename, 'wb') as f:
                for chunk in response.iter_content(chunk_size=8192):
                    f.write(chunk)
            
            logger.info(f"Downloaded {storage_id} to {local_filename}")
            return local_filename
            
        except Exception as e:
            logger.error(f"Download failed for {storage_id}: {e}")
            return None

    def upload_file(self, file_path: str) -> Optional[str]:
        """Upload file to Convex storage"""
        if not os.path.exists(file_path):
             return None

        try:
            # 1. Generate Upload URL
            upload_url = self.convex.mutation("files:generateUploadUrl", {})
            
            # 2. Upload
            with open(file_path, 'rb') as f:
                response = requests.post(upload_url, data=f, headers={"Content-Type": "text/plain"}) # Or guess mime type
                response.raise_for_status()
                result = response.json()
                storage_id = result.get("storageId")
                logger.info(f"Uploaded {file_path} to {storage_id}")
                return storage_id
        except Exception as e:
            logger.error(f"Upload failed for {file_path}: {e}")
            return None

    def _polling_loop(self):
        """Main loop: poll Convex -> send to coordinator"""
        logger.info(f"Polling Convex every {POLL_INTERVAL}s for new tasks...")
        
        while self.running:
            try:
                # Get queued tasks from Convex
                # Since we don't have listByStatus yet, we use listAll and filter
                # Or better, use the listByStatus query we added to tasks.ts (if deployed)
                # Let's try listByStatus first, fallback to listAll
                try:
                    tasks = self.convex.query("tasks:listByStatus", {"status": "queued"})
                except Exception:
                     # Fallback if query not deployed yet
                    all_tasks = self.convex.query("tasks:listAll")
                    tasks = [t for t in all_tasks if t.get("status") == "queued"]

                if tasks:
                    logger.info(f"Checking {len(tasks)} queued tasks...")
                
                for task in tasks:
                    task_id_str = str(task.get("taskId")) # String ID
                    convex_id = task.get("_id")           # Convex internal ID
                    
                    # C Coordinator now supports string IDs.
                    c_task_id = task_id_str

                    # Skip if already processing
                    if c_task_id in self.processing_tasks:
                        continue
                    
                    # PROCESS FILE: Check for fileStorageId first, then filePath
                    file_storage_id = task.get("fileStorageId")
                    file_path = task.get("filePath")
                    local_script_path = None
                    file_url = None
                    upload_url = None
                    
                    # ML Fields
                    task_type = task.get("taskType", "python")
                    requires_gpu = task.get("requiresGpu", False)
                    gpu_memory_mb = task.get("gpuMemoryMb", 0)
                    dataset_storage_id = task.get("datasetStorageId")
                    dataset_url = task.get("datasetUrl")
                    requirements_storage_id = task.get("requirementsStorageId")
                    
                    dataset_download_url = None
                    requirements_download_url = None

                    if file_storage_id:
                        # Get URL for distributed download
                        logger.info(f"Getting URL for storageId {file_storage_id}")
                        file_url = self.convex.query("files:getUrl", {"storageId": file_storage_id})
                        upload_url = self.convex.mutation("files:generateUploadUrl", {})
                        
                        if not file_url:
                             self.convex.mutation("tasks:updateStatus", {
                                "taskId": task_id_str,
                                "status": "failed",
                                "errorMessage": "Failed to get file URL"
                            })
                             continue
                        
                        # We don't download locally anymore for distributed workers
                        local_script_path = f"/tmp/{c_task_id}.py" # Dummy path for legacy compatibility

                    elif file_path:
                        # Fallback to local path (legacy)
                        if os.path.exists(file_path):
                            local_script_path = file_path
                        else:
                            logger.warning(f"Task {c_task_id} file not found: {file_path}")
                            self.convex.mutation("tasks:updateStatus", {
                                "taskId": task_id_str,
                                "status": "failed",
                                "errorMessage": "File not found on Admin Node"
                            })
                            continue
                    else:
                        # No file info
                        # But wait, maybe it's purely code string? For now assume file is required.
                        self.convex.mutation("tasks:updateStatus", {
                            "taskId": task_id_str,
                            "status": "failed",
                            "errorMessage": "No content provided (fileStorageId or filePath)"
                        })
                        continue

                    # Get Dataset URL (Convex storage or external)
                    if dataset_storage_id:
                        dataset_download_url = self.convex.query("files:getUrl", {"storageId": dataset_storage_id})
                    elif dataset_url:
                        dataset_download_url = dataset_url
                        
                    # Get Requirements URL
                    if requirements_storage_id:
                        requirements_download_url = self.convex.query("files:getUrl", {"storageId": requirements_storage_id})

                    # Send to coordinator
                    msg = {
                        "type": "NEW_TASK",
                        "task_id": c_task_id,
                        "task_type": task_type,
                        "file_path": local_script_path,
                        "file_url": file_url,
                        "upload_url": upload_url,
                        "dataset_url": dataset_download_url,
                        "requirements_url": requirements_download_url,
                        "requires_gpu": requires_gpu,
                        "gpu_memory_mb": int(gpu_memory_mb) if gpu_memory_mb else 0,
                        "priority": int(task.get("priority", 2)),
                        "resource_requirements": {
                            "cpu_cores": int(task.get("cpuCores", 1)),
                            "memory_mb": int(task.get("memoryMb", 512))
                        },
                        "max_execution_time": int(task.get("maxExecutionTime", 3600))
                    }
                    
                    if self.coordinator.send_json(msg):
                        self.processing_tasks.add(c_task_id)
                        logger.info(f"Submitted Task {c_task_id} to Coordinator (script: {local_script_path})")
                        
                        # Update Convex: queued -> assigned
                        self.convex.mutation("tasks:updateStatus", {
                            "taskId": task_id_str,
                            "status": "assigned"
                        })
                    else:
                        logger.error("Failed to send task to coordinator")
                
                # Sleep before next poll
                time.sleep(POLL_INTERVAL)
                
            except Exception as e:
                logger.error(f"Error in polling loop: {e}")
                time.sleep(POLL_INTERVAL)
    
    def _listen_to_coordinator(self):
        """Background thread: listen for coordinator responses"""
        logger.info("Started coordinator listener thread")
        
        while self.running:
            try:
                # Blocking receive
                message = self.coordinator.receive_json()
                
                if not message:
                    # Connection closed or error
                    if self.running:
                        logger.warning("Coordinator connection lost. Attempting to reconnect...")
                        self.coordinator.connected = False
                        time.sleep(2.0)
                        if self.coordinator.connect():
                             logger.info("Reconnected to coordinator.")
                        else:
                             logger.error("Reconnection failed.")
                    continue
                
                # LOG EVERY MESSAGE FOR DEBUGGING
                logger.debug(f"Received from coordinator: {message.get('type')}")
                self._handle_coordinator_message(message)
                
            except Exception as e:
                logger.error(f"Error in listener thread: {e}")
                time.sleep(1.0)
    
    def _handle_coordinator_message(self, message: Dict):
        """Handle messages from coordinator"""
        msg_type = message.get("type", "")
        
        if msg_type == "WORKER_UPDATE":
            # Handle worker status update
            try:
                w_id = message.get("worker_id")
                new_status = message.get("status")
                current_time = time.time()
                
                # Check cache to throttle updates
                cached = self.worker_cache.get(w_id)
                should_update = False
                
                if not cached:
                    should_update = True
                elif cached['status'] != new_status:
                    should_update = True
                elif (current_time - cached['last_update']) > 60:
                    should_update = True
                
                if should_update:
                    args = {
                        "workerId": w_id,
                        "hostname": message.get("hostname"),
                        "ipAddress": message.get("ip_address"),
                        "status": new_status,
                        "cpuUsage": float(message.get("cpu_usage", 0.0)),
                        "memoryUsed": int(message.get("memory_used", 0)),
                        "coordinatorId": COORDINATOR_ID,
                    }
                    
                    if message.get("current_task_id"):
                        args["taskId"] = message.get("current_task_id")

                    self.convex.mutation("workers:upsert", args)
                    logger.info(f"Updated worker {w_id} status to {new_status}")
                    
                    # Update cache
                    self.worker_cache[w_id] = {
                        'status': new_status,
                        'last_update': current_time
                    }
                else:
                    logger.debug(f"Throttled update for worker {w_id} (no change)")
                    
            except Exception as e:
                logger.error(f"Failed to update Convex worker status: {e}")
            return

        task_id = message.get("task_id")
        if task_id is None:
            return

        task_id_str = str(task_id)
        
        if msg_type == "TASK_COMPLETED":
            logger.info(f"Task {task_id} COMPLETED")
            
            output_file = message.get("output_file")
            model_path = message.get("model_path")
            logs_path = message.get("logs_path")
            task_dir = message.get("task_dir")
            
            output_storage_id = None
            model_storage_id = None
            logs_storage_id = None
            
            logger.info(f"Received artifact paths - Output: {output_file}, Model: {model_path}, Logs: {logs_path}")
            
            # Upload result if exists
            if output_file and os.path.exists(output_file):
                 logger.info(f"Uploading output file: {output_file}")
                 output_storage_id = self.upload_file(output_file)
            
            # Upload model if exists
            if model_path and os.path.exists(model_path):
                logger.info(f"Uploading model: {model_path}")
                model_storage_id = self.upload_file(model_path)
                
            # Upload logs if exists
            if logs_path and os.path.exists(logs_path):
                logger.info(f"Uploading logs: {logs_path}")
                logs_storage_id = self.upload_file(logs_path)

            # Determine final storage_id
            worker_storage_id = message.get("storage_id")
            # If worker sent an empty string (legacy/failed), treat as None
            if worker_storage_id and len(worker_storage_id.strip()) == 0:
                worker_storage_id = None
                
            final_storage_id = worker_storage_id if worker_storage_id else output_storage_id

            try:
                update_args = {
                    "taskId": task_id_str,
                    "status": "completed",
                    "executionTime": float(message.get("execution_time", 0.0)) * 1000,
                    "outputPath": output_file,
                    "outputStorageId": final_storage_id,
                    "modelStorageId": model_storage_id,
                    "logsStorageId": logs_storage_id,
                    "exitCode": float(message.get("exit_code", 0)),
                    "completedAt": time.time() * 1000
                }
                # Filter out None values to avoid validator errors
                update_args = {k: v for k, v in update_args.items() if v is not None}
                
                self.convex.mutation("tasks:updateStatus", update_args)
            except Exception as e:
                logger.error(f"Failed to update Convex for Task {task_id}: {e}")
            except Exception as e:
                logger.error(f"Failed to update Convex for Task {task_id}: {e}")
            
            self.processing_tasks.discard(task_id)
        
        elif msg_type == "TASK_FAILED":
            logger.warning(f"Task {task_id} FAILED: {message.get('reason')}")
            
            try:
                self.convex.mutation("tasks:updateStatus", {
                    "taskId": task_id_str,
                    "status": "failed",
                    "errorMessage": message.get("reason", "Unknown error"),
                    "completedAt": time.time() * 1000
                })
            except Exception as e:
                logger.error(f"Failed to update Convex (Fail) for Task {task_id}: {e}")
            
            self.processing_tasks.discard(task_id)
        
        elif msg_type == "STATUS_RESPONSE":
            logger.debug("Received status response (ignoring)")
            
        else:
            logger.warning(f"Unknown message type from coordinator: {msg_type}")

def main():
    """Main entry point"""
    logger.info("=" * 60)
    logger.info("Convex Bridge Service")
    logger.info("=" * 60)
    logger.info(f"Convex URL: {CONVEX_URL}")
    logger.info(f"Coordinator ID: {COORDINATOR_ID}")
    logger.info(f"Coordinator Name: {COORDINATOR_NAME}")
    logger.info(f"Coordinator: {COORDINATOR_HOST}:{COORDINATOR_PORT}")
    logger.info(f"Poll Interval: {POLL_INTERVAL}s")
    logger.info("=" * 60)

    bridge = ConvexBridge()
    bridge.start()


if __name__ == "__main__":
    main()
