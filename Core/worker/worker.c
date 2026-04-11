#include "worker.h"
#include "executor.h"
#include "network.h"
#include <cjson/cJSON.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

// detect_capabilities implementation
typedef struct {
  int has_gpu;
  char gpu_name[64];
  int gpu_memory_mb;
  int has_cuda;
  int has_pytorch;
  int has_tensorflow;
} WorkerCapabilities;

WorkerCapabilities detect_capabilities() {
  WorkerCapabilities caps = {0};

  // 1. Check for NVIDIA GPU via nvidia-smi
  FILE *fp = popen(
      "nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits",
      "r");
  if (fp) {
    char buf[128];
    if (fgets(buf, sizeof(buf), fp)) {
      caps.has_gpu = 1;
      // Parse "Name, Memory"
      char *comma = strchr(buf, ',');
      if (comma) {
        *comma = '\0';
        strncpy(caps.gpu_name, buf, sizeof(caps.gpu_name) - 1);
        caps.gpu_memory_mb = atoi(comma + 1);
      } else {
        strncpy(caps.gpu_name, buf, sizeof(caps.gpu_name) - 1);
      }
      // Remove newline
      char *nl = strchr(caps.gpu_name, '\n');
      if (nl)
        *nl = '\0';
    }
    pclose(fp);
  }

  // 2. Check for CUDA (nvcc)
  if (system("which nvcc > /dev/null 2>&1") == 0) {
    caps.has_cuda = 1;
  }

  // 3. Check for PyTorch/TensorFlow (via python)
  if (system("python3 -c \"import torch\" > /dev/null 2>&1") == 0)
    caps.has_pytorch = 1;
  if (system("python3 -c \"import tensorflow\" > /dev/null 2>&1") == 0)
    caps.has_tensorflow = 1;

  return caps;
}

void send_registration(WorkerState *state) {
  // Use "worker-[PID]" format as requested
  char unique_hostname[300];
  snprintf(unique_hostname, sizeof(unique_hostname), "worker-%d", getpid());

  WorkerCapabilities caps = detect_capabilities();

  char message[2048];
  snprintf(message, sizeof(message),
           "{\"type\":\"REGISTER\",\"hostname\":\"%s\",\"capabilities\":{"
           "\"has_python\":true,"
           "\"has_gpu\":%s,"
           "\"gpu_name\":\"%s\","
           "\"gpu_memory_mb\":%d,"
           "\"has_cuda\":%s,"
           "\"has_pytorch\":%s,"
           "\"has_tensorflow\":%s,"
           "\"max_cpu_cores\":4,\"max_memory_mb\":8192}}",
           unique_hostname, caps.has_gpu ? "true" : "false", caps.gpu_name,
           caps.gpu_memory_mb, caps.has_cuda ? "true" : "false",
           caps.has_pytorch ? "true" : "false",
           caps.has_tensorflow ? "true" : "false");

  send_json_message(state->socket_fd, message);
  printf("Sent REGISTER\n");
}

void handle_message(WorkerState *state, const char *json_str) {
  cJSON *json = cJSON_Parse(json_str);
  if (!json)
    return;

  cJSON *type = cJSON_GetObjectItem(json, "type");
  if (!type || !cJSON_IsString(type)) {
    cJSON_Delete(json);
    return;
  }

  if (strcmp(type->valuestring, "TASK_ASSIGNMENT") == 0) {
    execute_task(state, json);
  }

  cJSON_Delete(json);
}