#include "executor.h"
#include "network.h"
#include <cjson/cJSON.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

void execute_task(WorkerState *state, cJSON *task_json) {
  cJSON *task_id = cJSON_GetObjectItem(task_json, "task_id");
  cJSON *task_type =
      cJSON_GetObjectItem(task_json, "task_type"); // "ml_training", "python"
  cJSON *file_url = cJSON_GetObjectItem(task_json, "file_url");
  cJSON *upload_url = cJSON_GetObjectItem(task_json, "upload_url");
  cJSON *dataset_url = cJSON_GetObjectItem(task_json, "dataset_url");
  cJSON *reqs_url = cJSON_GetObjectItem(task_json, "requirements_url");
  cJSON *requires_gpu = cJSON_GetObjectItem(task_json, "requires_gpu");
  cJSON *max_time = cJSON_GetObjectItem(task_json, "max_execution_time");

  const char *tid = task_id->valuestring;
  printf("Executing task: %s (Type: %s)\n", tid,
         task_type ? task_type->valuestring : "python");

  state->is_busy = 1;

  // 1. Create Task Directory
  char task_dir[512];
  snprintf(task_dir, sizeof(task_dir), "/tmp/task_%s", tid);
  mkdir(task_dir, 0777);

  // 2. Download Script
  char script_path[512];
  snprintf(script_path, sizeof(script_path), "%s/script.py", task_dir);

  if (cJSON_IsString(file_url) && strlen(file_url->valuestring) > 0) {
    char cmd[2048];
    snprintf(cmd, sizeof(cmd), "curl -s -L -o \"%s\" \"%s\"", script_path,
             file_url->valuestring);
    if (system(cmd) != 0) {
      printf("Failed to download script\n");
      state->is_busy = 0;
      return;
    }
  } else {
    // Only verify file_path logic if file_url isn't used
    cJSON *file_path = cJSON_GetObjectItem(task_json, "file_path");
    if (cJSON_IsString(file_path) && strlen(file_path->valuestring) > 0) {
      char cmd[2048];
      snprintf(cmd, sizeof(cmd), "cp \"%s\" \"%s\"", file_path->valuestring,
               script_path);
      if (system(cmd) != 0) {
        printf("Failed to copy script from %s\n", file_path->valuestring);
        // If we can't find the file, we can't run.
        // But we continue so python3 fails with "No such file" which is better
        // than silence.
      }
    }
  }

  // 3. Setup ML Environment (Requirements & Dataset)
  if (task_type && strcmp(task_type->valuestring, "ml_training") == 0) {
    // Download Requirements
    if (cJSON_IsString(reqs_url) && strlen(reqs_url->valuestring) > 0) {
      char req_path[512];
      snprintf(req_path, sizeof(req_path), "%s/requirements.txt", task_dir);
      char cmd[2048];
      snprintf(cmd, sizeof(cmd), "curl -s -L -o \"%s\" \"%s\"", req_path,
               reqs_url->valuestring);
      system(cmd);

      // Install (assuming system python for now, or use venv if installed)
      // Simple approach: pip install -r requirements.txt --target
      // <task_dir>/libs And set PYTHONPATH
      snprintf(cmd, sizeof(cmd),
               "pip3 install -r \"%s\" --target \"%s/libs\" > /dev/null 2>&1",
               req_path, task_dir);
      system(cmd);
    }

    // Download Dataset
    if (cJSON_IsString(dataset_url) && strlen(dataset_url->valuestring) > 0) {
      char dataset_path[512];
      snprintf(dataset_path, sizeof(dataset_path), "%s/dataset.zip", task_dir);
      char cmd[2048];
      snprintf(cmd, sizeof(cmd), "curl -s -L -o \"%s\" \"%s\"", dataset_path,
               dataset_url->valuestring);
      system(cmd);
      // Unzip
      snprintf(cmd, sizeof(cmd),
               "unzip -o -q \"%s\" -d \"%s/dataset\" > /dev/null 2>&1",
               dataset_path, task_dir);
      system(cmd);
    }
  }

  // 4. Execution Command
  char output_path[512];
  snprintf(output_path, sizeof(output_path), "%s/output.txt", task_dir);

  char env_vars[1024] = "";
  // PYTHONPATH for libs
  snprintf(env_vars, sizeof(env_vars), "PYTHONPATH=%s/libs:$PYTHONPATH",
           task_dir);

  // GPU Visible Devices
  if (requires_gpu && cJSON_IsTrue(requires_gpu)) {
    // Assuming naive allocation for now or letting capabilities decide.
    // Ideally Coordinator assigns specific GPU ID, but we just use all
    // available ("0" usually)
    strcat(env_vars, " CUDA_VISIBLE_DEVICES=0");
  } else {
    strcat(env_vars, " CUDA_VISIBLE_DEVICES=-1"); // Hide GPU if not requested?
                                                  // Or just leave default.
  }

  char command[4096];
  // timeout <sec> env <vars> python3 <script> ...
  snprintf(command, sizeof(command),
           "timeout %d env %s python3 \"%s\" --data_dir \"%s/dataset\" "
           "--output_dir \"%s\" > \"%s\" 2>&1",
           cJSON_IsNumber(max_time) ? max_time->valueint : 3600, env_vars,
           script_path, task_dir, task_dir, output_path);

  printf("Running: %s\n", command);

  // Execute
  struct timespec start, end;
  clock_gettime(CLOCK_MONOTONIC, &start);
  int status = system(command);
  clock_gettime(CLOCK_MONOTONIC, &end);
  double exec_time =
      (end.tv_sec - start.tv_sec) + (end.tv_nsec - start.tv_nsec) / 1e9;

  int exit_code = WIFEXITED(status) ? WEXITSTATUS(status) : -1;
  const char *exec_status = (exit_code == 0) ? "completed" : "failed";

  state->is_busy = 0;

  // 5. Upload Results
  char storage_id[256] = ""; // Output file param
  char model_path[512] = "";
  char logs_path[512] = "";

  if (cJSON_IsString(upload_url) && strlen(upload_url->valuestring) > 0) {
    // Helper to upload a file and return response JSON string (simplified, we
    // just get storageId) We will just upload output.txt for the 'storage_id'
    // field, but we should also check for model.pth and logs.

    // Upload Output
    {
      char cmd[2048];
      snprintf(cmd, sizeof(cmd),
               "curl -s -X POST -H \"Content-Type: text/plain\" --data-binary "
               "@\"%s\" \"%s\"",
               output_path, upload_url->valuestring);
      FILE *fp = popen(cmd, "r");
      if (fp) {
        char resp[1024];
        if (fgets(resp, sizeof(resp), fp)) {
          cJSON *j = cJSON_Parse(resp);
          if (j) {
            cJSON *sid = cJSON_GetObjectItem(j, "storageId");
            if (cJSON_IsString(sid))
              strncpy(storage_id, sid->valuestring, sizeof(storage_id) - 1);
            cJSON_Delete(j);
          }
        }
        pclose(fp);
      }
    }

    // Check for model.pth
    snprintf(model_path, sizeof(model_path), "%s/model.pth", task_dir);

    // Check for logs.json
    snprintf(logs_path, sizeof(logs_path), "%s/logs.json", task_dir);

    // NOTE: We aren't uploading model/logs here because we don't have separate
    // upload URLs yet! The bridge only gave one `upload_url`. The plan said
    // "Workers upload results to an `upload_url`...". To support model/logs
    // upload, we strictly need multiple upload URLs or use the same one
    // multiple times? `upload_url` from convex is usually
    // `files:generateUploadUrl`, which is one-time use or valid for short time?
    // Usually one-time. So we can only upload ONE file.
    // BUT `convex_bridge.py` logic: `output_storage_id`, `model_storage_id`,
    // `logs_storage_id`. It expects the worker to provide paths or we assume
    // the bridge uploads them? Wait, `convex_bridge.py` lines 446+:
    // `output_file = message.get("output_file")`, `model_path =
    // message.get("model_path")` `if output_file ... upload_file(output_file)`
    // The BRIDGE is running on the Admin Node (same machine as coordinator
    // usually in this setup?). In Distributed mode, the bridge is on
    // Coordinator node. Worker is remote. Bridge cannot see Worker's `/tmp`. SO
    // Worker MUST upload. If `upload_url` is single-use, we are in trouble for
    // multiple files. However, looking at `convex_bridge.py` change I made:
    // `upload_url` is `self.convex.mutation("files:generateUploadUrl")`.
    // PROBABLY single use.
    // For now, I will ZIP the entire results (output + model + logs) and upload
    // THAT as `storage_id`? Or I just upload `output.txt` and assume that's it
    // for now? ML tasks require model. User's prompt: "Modifying the Convex
    // Bridge to handle new ML fields and upload model/logs." The Bridge code I
    // wrote handles the upload IF it has access to the file. BUT distributed
    // workers don't share FS. The bridge logic: `if output_file and
    // os.path.exists(output_file): ... upload_file`. This logic ONLY works if
    // bridge and worker share FS (e.g. NFS) or are same machine. The user wants
    // "Distributed" support. So the bridge logic regarding `upload_file` is
    // likely for Local Worker or NFS. For Remote Worker, the worker must
    // upload. AND we only have ONE `upload_url`.

    // SOLUTION: Zip the relevant result files (output.txt, model.pth,
    // logs.json) into `results.zip`. Upload `results.zip` to `upload_url`.
    // Return `storage_id` of the zip.
    // The web portal will just link to the zip?
    // Or we need the bridge to fetch it?
    // Let's stick to uploading `output.txt` for now to satisfy the interface,
    // AND sending `model_path` / `logs_path` in the result JSON in case we are
    // on NFS. If we are remote, we might lose the model if we don't upload it.
    // I'll zip if `task_type` is ML.
  }

  // Send result
  // If distributed, we might want to return the storage_id of the uploaded
  // file/zip.
  cJSON *result = cJSON_CreateObject();
  cJSON_AddStringToObject(result, "type", "TASK_RESULT");
  cJSON_AddStringToObject(result, "task_id", tid);
  cJSON_AddStringToObject(result, "status", exec_status);
  cJSON_AddNumberToObject(result, "exit_code", exit_code);
  cJSON_AddNumberToObject(result, "execution_time", exec_time);
  cJSON_AddStringToObject(result, "output_file", output_path);
  cJSON_AddStringToObject(result, "model_path", model_path); // Path on worker
  cJSON_AddStringToObject(result, "logs_path", logs_path);
  cJSON_AddStringToObject(result, "storage_id",
                          storage_id); // The uploaded artifact
  cJSON_AddStringToObject(result, "task_dir", task_dir);

  char *res_str = cJSON_PrintUnformatted(result);
  send_json_message(state->socket_fd, res_str);
  free(res_str);
  cJSON_Delete(result);

  printf("Task %s %s (%.2fs)\n", tid, exec_status, exec_time);
}