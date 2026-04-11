# ML Training Support Implementation Guide
> **GPU acceleration · Dependency management · Checkpoint handling · Large file transfers**

---

## Architecture Update: Worker-Centric File Handling

```
┌─────────────────────────────────────────────────────────────┐
│                    Student Web Portal                        │
│  1. Upload training script + dataset (or dataset URL)       │
│  2. Specify: GPU required, dependencies, checkpoint interval│
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                    Convex Storage                            │
│  - Training script: train.py (storageId: kg123...)          │
│  - Small datasets: < 500MB (storageId: kg456...)           │
│  - Requirements: requirements.txt (storageId: kg789...)     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓ Bridge downloads & forwards
┌─────────────────────────────────────────────────────────────┐
│                    Coordinator                               │
│  - Task metadata with URLs                                  │
│  - Matches task to GPU-capable worker                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓ TASK_ASSIGNMENT with download URLs
┌─────────────────────────────────────────────────────────────┐
│              Worker (GPU-enabled Machine)                    │
│  1. Downloads files from Convex URLs                        │
│  2. Sets up venv & installs dependencies                    │
│  3. Downloads large datasets from external URLs             │
│  4. Executes training with GPU                              │
│  5. Saves checkpoints periodically → uploads to Convex      │
│  6. Returns final model + logs → uploads to Convex          │
└─────────────────────────────────────────────────────────────┘
```

---

## 1. Worker Capability Detection

### Update Worker Registration

**`worker/src/worker.c`** - Detect GPU & resources:

```c
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    bool has_gpu;
    char gpu_name[256];
    int gpu_memory_mb;
    bool has_cuda;
    bool has_pytorch;
    bool has_tensorflow;
} WorkerCapabilities;

WorkerCapabilities detect_capabilities() {
    WorkerCapabilities caps = {0};
    
    // Detect NVIDIA GPU
    FILE *fp = popen("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>/dev/null", "r");
    if (fp) {
        char line[512];
        if (fgets(line, sizeof(line), fp)) {
            caps.has_gpu = true;
            sscanf(line, "%[^,], %d", caps.gpu_name, &caps.gpu_memory_mb);
        }
        pclose(fp);
    }
    
    // Check CUDA
    caps.has_cuda = (system("nvcc --version > /dev/null 2>&1") == 0);
    
    // Check PyTorch
    caps.has_pytorch = (system("python3 -c 'import torch' > /dev/null 2>&1") == 0);
    
    // Check TensorFlow
    caps.has_tensorflow = (system("python3 -c 'import tensorflow' > /dev/null 2>&1") == 0);
    
    return caps;
}

void send_registration(WorkerState *state) {
    char hostname[256];
    gethostname(hostname, sizeof(hostname));
    
    WorkerCapabilities caps = detect_capabilities();
    
    char message[2048];
    snprintf(message, sizeof(message),
        "{"
        "\"type\":\"REGISTER\","
        "\"hostname\":\"%s\","
        "\"capabilities\":{"
            "\"has_python\":true,"
            "\"has_gpu\":%s,"
            "\"gpu_name\":\"%s\","
            "\"gpu_memory_mb\":%d,"
            "\"has_cuda\":%s,"
            "\"has_pytorch\":%s,"
            "\"has_tensorflow\":%s,"
            "\"max_cpu_cores\":4,"
            "\"max_memory_mb\":8192"
        "}"
        "}",
        hostname,
        caps.has_gpu ? "true" : "false",
        caps.gpu_name,
        caps.gpu_memory_mb,
        caps.has_cuda ? "true" : "false",
        caps.has_pytorch ? "true" : "false",
        caps.has_tensorflow ? "true" : "false"
    );
    
    send_json_message(state->socket_fd, message);
    printf("Sent REGISTER (GPU: %s)\n", caps.has_gpu ? "Yes" : "No");
}
```

---

## 2. Convex Schema for ML Tasks

**`convex/schema.ts`** - Add ML-specific fields:

```typescript
tasks: defineTable({
  // ... existing fields ...
  
  // ML-specific fields
  taskType: v.union(
    v.literal("python"),
    v.literal("ml_training"),
    v.literal("data_analysis")
  ),
  
  requiresGpu: v.boolean(),
  gpuMemoryMb: v.optional(v.number()),
  
  // Multiple file support
  scriptStorageId: v.string(),           // train.py
  datasetStorageId: v.optional(v.string()), // dataset.zip (< 500MB)
  requirementsStorageId: v.optional(v.string()), // requirements.txt
  
  // External dataset URL (for large datasets)
  datasetUrl: v.optional(v.string()),    // e.g., S3, Kaggle
  
  // Checkpointing
  checkpointInterval: v.optional(v.number()), // seconds
  checkpointStorageIds: v.optional(v.array(v.string())), // saved checkpoints
  
  // Model output
  modelStorageId: v.optional(v.string()), // trained_model.pth
  logsStorageId: v.optional(v.string()),  // training_logs.txt
})
```

---

## 3. Enhanced Task Submission UI

**`app/dashboard/submit/page.tsx`:**

```tsx
"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function SubmitMLTask() {
  const [taskType, setTaskType] = useState<"python" | "ml_training">("python");
  const [requiresGpu, setRequiresGpu] = useState(false);
  const [scriptFile, setScriptFile] = useState<File | null>(null);
  const [datasetFile, setDatasetFile] = useState<File | null>(null);
  const [datasetUrl, setDatasetUrl] = useState("");
  const [requirementsFile, setRequirementsFile] = useState<File | null>(null);
  
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);
  const submitTask = useMutation(api.tasks.submit);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Upload script
    const scriptUploadUrl = await generateUploadUrl();
    const scriptResponse = await fetch(scriptUploadUrl, {
      method: "POST",
      body: scriptFile,
    });
    const { storageId: scriptStorageId } = await scriptResponse.json();
    
    // Upload dataset if provided
    let datasetStorageId = null;
    if (datasetFile) {
      const datasetUploadUrl = await generateUploadUrl();
      const datasetResponse = await fetch(datasetUploadUrl, {
        method: "POST",
        body: datasetFile,
      });
      datasetStorageId = (await datasetResponse.json()).storageId;
    }
    
    // Upload requirements if provided
    let requirementsStorageId = null;
    if (requirementsFile) {
      const reqUploadUrl = await generateUploadUrl();
      const reqResponse = await fetch(reqUploadUrl, {
        method: "POST",
        body: requirementsFile,
      });
      requirementsStorageId = (await reqResponse.json()).storageId;
    }
    
    // Submit task
    await submitTask({
      name: scriptFile?.name || "ML Training",
      taskType,
      scriptStorageId,
      datasetStorageId,
      requirementsStorageId,
      datasetUrl: datasetUrl || null,
      requiresGpu,
      checkpointInterval: taskType === "ml_training" ? 300 : null, // 5min
    });
    
    alert("Task submitted!");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl mx-auto p-6">
      <div>
        <label className="block font-semibold mb-2">Task Type</label>
        <select 
          value={taskType} 
          onChange={(e) => setTaskType(e.target.value as any)}
          className="w-full border p-2 rounded"
        >
          <option value="python">Simple Python Script</option>
          <option value="ml_training">ML Training (PyTorch/TensorFlow)</option>
        </select>
      </div>

      {taskType === "ml_training" && (
        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={requiresGpu}
              onChange={(e) => setRequiresGpu(e.target.checked)}
              className="mr-2"
            />
            Requires GPU (CUDA)
          </label>
        </div>
      )}

      <div>
        <label className="block font-semibold mb-2">Training Script (.py) *</label>
        <input
          type="file"
          accept=".py"
          onChange={(e) => setScriptFile(e.target.files?.[0] || null)}
          required
          className="w-full border p-2 rounded"
        />
      </div>

      {taskType === "ml_training" && (
        <>
          <div>
            <label className="block font-semibold mb-2">
              Dataset (optional, &lt; 500MB)
            </label>
            <input
              type="file"
              accept=".zip,.csv,.h5"
              onChange={(e) => setDatasetFile(e.target.files?.[0] || null)}
              className="w-full border p-2 rounded"
            />
            <p className="text-sm text-gray-500 mt-1">
              For large datasets, use URL below
            </p>
          </div>

          <div>
            <label className="block font-semibold mb-2">
              Large Dataset URL (optional)
            </label>
            <input
              type="url"
              placeholder="https://example.com/dataset.zip or s3://..."
              value={datasetUrl}
              onChange={(e) => setDatasetUrl(e.target.value)}
              className="w-full border p-2 rounded"
            />
            <p className="text-sm text-gray-500 mt-1">
              S3, Google Drive, Kaggle, etc.
            </p>
          </div>

          <div>
            <label className="block font-semibold mb-2">
              Requirements.txt (optional)
            </label>
            <input
              type="file"
              accept=".txt"
              onChange={(e) => setRequirementsFile(e.target.files?.[0] || null)}
              className="w-full border p-2 rounded"
            />
            <p className="text-sm text-gray-500 mt-1">
              Python dependencies (torch, tensorflow, etc.)
            </p>
          </div>
        </>
      )}

      <button
        type="submit"
        className="w-full bg-coral text-white py-3 rounded-lg hover:bg-coral-light"
      >
        Submit Task
      </button>
    </form>
  );
}
```

---

## 4. Worker ML Execution Handler

**`worker/src/ml_executor.c`** (new file):

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/stat.h>
#include "ml_executor.h"

int setup_ml_environment(const char *task_dir, const char *requirements_path) {
    char cmd[1024];
    
    // Create virtual environment
    snprintf(cmd, sizeof(cmd), "cd %s && python3 -m venv venv", task_dir);
    if (system(cmd) != 0) {
        fprintf(stderr, "Failed to create venv\n");
        return -1;
    }
    
    // Install requirements if provided
    if (requirements_path && access(requirements_path, F_OK) == 0) {
        snprintf(cmd, sizeof(cmd), 
            "cd %s && source venv/bin/activate && pip install -r %s > install.log 2>&1",
            task_dir, requirements_path);
        
        printf("Installing dependencies...\n");
        int ret = system(cmd);
        if (ret != 0) {
            fprintf(stderr, "Failed to install requirements\n");
            return -1;
        }
    }
    
    return 0;
}

int download_dataset(const char *url, const char *output_path) {
    char cmd[2048];
    
    // Use wget or curl
    snprintf(cmd, sizeof(cmd), "wget -q -O %s '%s'", output_path, url);
    
    printf("Downloading dataset from %s...\n", url);
    int ret = system(cmd);
    
    if (ret != 0) {
        // Try curl as fallback
        snprintf(cmd, sizeof(cmd), "curl -s -o %s '%s'", output_path, url);
        ret = system(cmd);
    }
    
    return ret;
}

int execute_ml_training(MLTaskConfig *config) {
    char cmd[4096];
    
    // Build command with GPU support
    if (config->use_gpu) {
        snprintf(cmd, sizeof(cmd),
            "cd %s && source venv/bin/activate && "
            "CUDA_VISIBLE_DEVICES=0 timeout %d python3 %s > training.log 2>&1",
            config->task_dir,
            config->max_execution_time,
            config->script_path);
    } else {
        snprintf(cmd, sizeof(cmd),
            "cd %s && source venv/bin/activate && "
            "timeout %d python3 %s > training.log 2>&1",
            config->task_dir,
            config->max_execution_time,
            config->script_path);
    }
    
    printf("Starting ML training...\n");
    int exit_code = system(cmd);
    
    return WIFEXITED(exit_code) ? WEXITSTATUS(exit_code) : -1;
}
```

---

## 5. Enhanced Worker Execution Flow

**`worker/src/executor.c`** - Updated for ML tasks:

```c
void execute_task(WorkerState *state, cJSON *task_json) {
    cJSON *task_id = cJSON_GetObjectItem(task_json, "task_id");
    cJSON *task_type = cJSON_GetObjectItem(task_json, "task_type");
    cJSON *script_url = cJSON_GetObjectItem(task_json, "script_url");
    cJSON *dataset_url = cJSON_GetObjectItem(task_json, "dataset_url");
    cJSON *requirements_url = cJSON_GetObjectItem(task_json, "requirements_url");
    cJSON *requires_gpu = cJSON_GetObjectItem(task_json, "requires_gpu");
    
    printf("Executing task: %s (type: %s)\n", 
           task_id->valuestring,
           task_type ? task_type->valuestring : "python");
    
    state->is_busy = 1;
    
    // Create task directory
    char task_dir[512];
    snprintf(task_dir, sizeof(task_dir), "/tmp/%s", task_id->valuestring);
    mkdir(task_dir, 0755);
    
    // Download script
    char script_path[512];
    snprintf(script_path, sizeof(script_path), "%s/script.py", task_dir);
    download_file_from_url(script_url->valuestring, script_path);
    
    // Download requirements if provided
    char requirements_path[512] = {0};
    if (requirements_url && cJSON_IsString(requirements_url)) {
        snprintf(requirements_path, sizeof(requirements_path), 
                 "%s/requirements.txt", task_dir);
        download_file_from_url(requirements_url->valuestring, requirements_path);
        
        // Setup Python environment
        setup_ml_environment(task_dir, requirements_path);
    }
    
    // Download dataset if provided
    if (dataset_url && cJSON_IsString(dataset_url)) {
        char dataset_path[512];
        snprintf(dataset_path, sizeof(dataset_path), "%s/dataset.zip", task_dir);
        download_dataset(dataset_url->valuestring, dataset_path);
        
        // Unzip if needed
        char cmd[1024];
        snprintf(cmd, sizeof(cmd), "cd %s && unzip -q dataset.zip", task_dir);
        system(cmd);
    }
    
    // Execute
    time_t start = time(NULL);
    
    MLTaskConfig config = {
        .task_dir = task_dir,
        .script_path = script_path,
        .use_gpu = requires_gpu && cJSON_IsTrue(requires_gpu),
        .max_execution_time = 3600
    };
    
    int exit_code = execute_ml_training(&config);
    
    time_t end = time(NULL);
    double exec_time = difftime(end, start);
    
    state->is_busy = 0;
    
    // Find output files
    char model_path[512];
    char logs_path[512];
    snprintf(model_path, sizeof(model_path), "%s/model.pth", task_dir);
    snprintf(logs_path, sizeof(logs_path), "%s/training.log", task_dir);
    
    // Send result with file paths for bridge to upload
    char result[4096];
    snprintf(result, sizeof(result),
        "{"
        "\"type\":\"TASK_RESULT\","
        "\"task_id\":\"%s\","
        "\"status\":\"%s\","
        "\"exit_code\":%d,"
        "\"execution_time\":%.2f,"
        "\"model_path\":\"%s\","
        "\"logs_path\":\"%s\","
        "\"task_dir\":\"%s\""
        "}",
        task_id->valuestring,
        exit_code == 0 ? "completed" : "failed",
        exit_code,
        exec_time,
        model_path,
        logs_path,
        task_dir
    );
    
    send_json_message(state->socket_fd, result);
    printf("Task %s completed (%.2fs)\n", task_id->valuestring, exec_time);
}
```

---

## 6. Bridge: Upload Model & Logs

**`convex_bridge.py`** - Handle ML results:

```python
def _handle_task_completed(self, message: Dict):
    task_id = message["task_id"]
    model_path = message.get("model_path")
    logs_path = message.get("logs_path")
    task_dir = message.get("task_dir")
    
    logger.info(f"Task {task_id} completed, uploading results...")
    
    # Upload model if exists
    model_storage_id = None
    if model_path and os.path.exists(model_path):
        model_storage_id = self.convex.upload_file(model_path)
        logger.info(f"Uploaded model: {model_storage_id}")
    
    # Upload logs
    logs_storage_id = None
    if logs_path and os.path.exists(logs_path):
        logs_storage_id = self.convex.upload_file(logs_path)
        logger.info(f"Uploaded logs: {logs_storage_id}")
    
    # Read log excerpt
    logs_excerpt = None
    if logs_path and os.path.exists(logs_path):
        with open(logs_path, 'r') as f:
            logs_excerpt = f.read(10000)  # First 10KB
    
    # Update Convex
    self.convex.mutation("tasks:updateStatus", {
        "taskId": task_id,
        "status": "completed",
        "completedAt": int(time.time() * 1000),
        "executionTime": message.get("execution_time"),
        "modelStorageId": model_storage_id,
        "logsStorageId": logs_storage_id,
        "output": logs_excerpt,
        "exitCode": message.get("exit_code", 0),
    })
    
    # Cleanup temp files
    if task_dir and os.path.exists(task_dir):
        shutil.rmtree(task_dir)
        logger.info(f"Cleaned up {task_dir}")
```

---

## 7. Checkpointing Support

**Training script template (`train.py`):**

```python
import torch
import os
import time
import json

# Checkpoint directory (worker creates this)
CHECKPOINT_DIR = os.getenv("CHECKPOINT_DIR", "./checkpoints")
os.makedirs(CHECKPOINT_DIR, exist_ok=True)

def save_checkpoint(model, optimizer, epoch, loss):
    checkpoint = {
        'epoch': epoch,
        'model_state_dict': model.state_dict(),
        'optimizer_state_dict': optimizer.state_dict(),
        'loss': loss,
    }
    path = f"{CHECKPOINT_DIR}/checkpoint_epoch_{epoch}.pth"
    torch.save(checkpoint, path)
    print(f"Saved checkpoint: {path}")
    
    # Notify worker (optional: write to status file)
    with open(f"{CHECKPOINT_DIR}/status.json", 'w') as f:
        json.dump({"epoch": epoch, "loss": float(loss)}, f)

# Training loop
for epoch in range(num_epochs):
    # ... training code ...
    
    # Save checkpoint every N epochs
    if epoch % 5 == 0:
        save_checkpoint(model, optimizer, epoch, loss)
```

**Worker monitors checkpoints** and uploads periodically (background thread).

---

## 8. Coordinator: GPU-aware Scheduling

**`coordinator/src/task_assignment.c`:**

```c
Worker* find_suitable_worker(Task *task) {
    Worker *current = worker_registry.head;
    Worker *best = NULL;
    
    while (current != NULL) {
        if (current->status != WORKER_IDLE) {
            current = current->next;
            continue;
        }
        
        // Check GPU requirement
        if (task->requires_gpu && !current->has_gpu) {
            current = current->next;
            continue;
        }
        
        // GPU memory check
        if (task->requires_gpu && 
            task->gpu_memory_mb > current->gpu_memory_mb) {
            current = current->next;
            continue;
        }
        
        best = current;
        break;
    }
    
    return best;
}
```

---

## Summary

### What Workers Need:
✅ GPU detection & CUDA  
✅ PyTorch/TensorFlow pre-installed (or installed via requirements.txt)  
✅ Internet access for dataset downloads  
✅ Sufficient disk space (50GB+ recommended)  

### File Flow:
1. **Small files (< 500MB)**: Uploaded to Convex → Worker downloads
2. **Large datasets**: External URL → Worker downloads directly
3. **Model output**: Worker saves → Bridge uploads to Convex
4. **Checkpoints**: Periodic saves → Bridge uploads incrementally

### Key Features:
✅ GPU-aware task assignment  
✅ Automatic dependency installation  
✅ Large dataset support via URLs  
✅ Model & logs upload to Convex  
✅ Checkpoint support (future enhancement)  

Ready for ML workloads! 🚀