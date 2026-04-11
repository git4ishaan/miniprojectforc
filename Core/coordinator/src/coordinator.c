/*
 * coordinator.c
 * Technical Overviewer — core coordination logic
 */

#include "../include/coordinator.h"
#include <stdarg.h>

/* ═══════════════════════════════════════════════════════════════════════════
 * GLOBAL STATE DEFINITIONS
 * ═══════════════════════════════════════════════════════════════════════════
 */
Task *task_queue = NULL;
int task_queue_size = 0;
pthread_mutex_t queue_mutex = PTHREAD_MUTEX_INITIALIZER;

Worker *worker_list = NULL;
int worker_count = 0;
pthread_mutex_t worker_mutex = PTHREAD_MUTEX_INITIALIZER;

int admin_socket_fd = -1;
pthread_mutex_t admin_socket_mutex = PTHREAD_MUTEX_INITIALIZER;

FILE *log_fp = NULL;
static pthread_mutex_t log_mutex = PTHREAD_MUTEX_INITIALIZER;

/* ═══════════════════════════════════════════════════════════════════════════
 * LOGGING
 * ═══════════════════════════════════════════════════════════════════════════
 */
void log_message(const char *level, const char *fmt, ...) {
  pthread_mutex_lock(&log_mutex);
  time_t t = time(NULL);
  struct tm *tm = localtime(&t);
  char ts[32];
  strftime(ts, sizeof(ts), "%Y-%m-%d %H:%M:%S", tm);
  va_list args;
  printf("[%s] [%s] ", ts, level);
  va_start(args, fmt);
  vprintf(fmt, args);
  va_end(args);
  printf("\n");
  fflush(stdout);
  if (log_fp) {
    fprintf(log_fp, "[%s] [%s] ", ts, level);
    va_start(args, fmt);
    vfprintf(log_fp, fmt, args);
    va_end(args);
    fprintf(log_fp, "\n");
    fflush(log_fp);
  }
  pthread_mutex_unlock(&log_mutex);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * TASK TRAY - NEW_TASK (String ID version)
 * ═══════════════════════════════════════════════════════════════════════════
 */
static void task_tray_process_new_task(cJSON *msg) {
  cJSON *j_task_id = cJSON_GetObjectItem(msg, "task_id");
  cJSON *j_file = cJSON_GetObjectItem(msg, "file_path");
  cJSON *j_url = cJSON_GetObjectItem(msg, "file_url");
  cJSON *j_upload = cJSON_GetObjectItem(msg, "upload_url");
  cJSON *j_priority = cJSON_GetObjectItem(msg, "priority");

  cJSON *j_maxtime = cJSON_GetObjectItem(msg, "max_execution_time");

  // ML Fields
  cJSON *j_type = cJSON_GetObjectItem(msg, "task_type");
  cJSON *j_dataset = cJSON_GetObjectItem(msg, "dataset_url");
  cJSON *j_reqs = cJSON_GetObjectItem(msg, "requirements_url");
  cJSON *j_gpu = cJSON_GetObjectItem(msg, "requires_gpu");
  cJSON *j_gpu_mem = cJSON_GetObjectItem(msg, "gpu_memory_mb");

  // Allow task_id to be string or number, convert to string
  char task_id_str[64];
  if (cJSON_IsString(j_task_id)) {
    strncpy(task_id_str, j_task_id->valuestring, sizeof(task_id_str) - 1);
  } else if (cJSON_IsNumber(j_task_id)) {
    snprintf(task_id_str, sizeof(task_id_str), "%d", j_task_id->valueint);
  } else {
    LOG_ERROR("Task Tray: missing/invalid task_id");
    return;
  }
  task_id_str[63] = '\0';

  /* file_path might be NULL if using pure URL, but let's allow it */
  /*
  if (!cJSON_IsString(j_file)) {
    LOG_ERROR("Task Tray: missing file_path");
    return;
  }
  */

  Task *t = calloc(1, sizeof(Task));
  if (!t)
    return;

  strncpy(t->task_id, task_id_str, sizeof(t->task_id) - 1);
  if (cJSON_IsString(j_file))
    strncpy(t->file_path, j_file->valuestring, sizeof(t->file_path) - 1);
  if (cJSON_IsString(j_url))
    strncpy(t->file_url, j_url->valuestring, sizeof(t->file_url) - 1);
  if (cJSON_IsString(j_upload))
    strncpy(t->upload_url, j_upload->valuestring, sizeof(t->upload_url) - 1);
  if (cJSON_IsString(j_upload))
    strncpy(t->upload_url, j_upload->valuestring, sizeof(t->upload_url) - 1);

  if (cJSON_IsString(j_type))
    strncpy(t->task_type, j_type->valuestring, sizeof(t->task_type) - 1);
  if (cJSON_IsString(j_dataset))
    strncpy(t->dataset_url, j_dataset->valuestring, sizeof(t->dataset_url) - 1);
  if (cJSON_IsString(j_reqs))
    strncpy(t->requirements_url, j_reqs->valuestring,
            sizeof(t->requirements_url) - 1);

  t->requires_gpu = j_gpu ? (cJSON_IsTrue(j_gpu) ? 1 : 0) : 0;
  t->gpu_memory_mb = j_gpu_mem ? j_gpu_mem->valueint : 0;

  t->priority = j_priority ? j_priority->valueint : 2;
  t->max_execution_time = j_maxtime ? j_maxtime->valueint : 3600;
  t->status = TASK_QUEUED;
  t->assigned_worker_id = -1;
  t->submitted_at = time(NULL);

  LOG_INFO("Task Tray: received task %s (priority=%d)", t->task_id,
           t->priority);
  qm_enqueue(t);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * OUTPUT TRAY (String ID version)
 * ═══════════════════════════════════════════════════════════════════════════
 */
void output_tray_process_result(cJSON *msg, int worker_id) {
  cJSON *j_task_id = cJSON_GetObjectItem(msg, "task_id");
  cJSON *j_status = cJSON_GetObjectItem(msg, "status");
  cJSON *j_exec_time = cJSON_GetObjectItem(msg, "execution_time");
  cJSON *j_output = cJSON_GetObjectItem(msg, "output_file");
  cJSON *j_model = cJSON_GetObjectItem(msg, "model_path");
  cJSON *j_logs = cJSON_GetObjectItem(msg, "logs_path");
  cJSON *j_storage = cJSON_GetObjectItem(msg, "storage_id");
  cJSON *j_exit_code = cJSON_GetObjectItem(msg, "exit_code");

  char task_id_str[64];
  if (cJSON_IsString(j_task_id)) {
    strncpy(task_id_str, j_task_id->valuestring, sizeof(task_id_str) - 1);
  } else if (cJSON_IsNumber(j_task_id)) {
    snprintf(task_id_str, sizeof(task_id_str), "%d", j_task_id->valueint);
  } else {
    LOG_ERROR("Output Tray: result missing task_id");
    return;
  }

  double exec_time =
      cJSON_IsNumber(j_exec_time) ? j_exec_time->valuedouble : 0.0;
  const char *status_str =
      cJSON_IsString(j_status) ? j_status->valuestring : "unknown";
  const char *output_file =
      cJSON_IsString(j_output) ? j_output->valuestring : "";
  const char *model_path = cJSON_IsString(j_model) ? j_model->valuestring : "";
  const char *logs_path = cJSON_IsString(j_logs) ? j_logs->valuestring : "";
  const char *storage_id =
      cJSON_IsString(j_storage) ? j_storage->valuestring : "";
  int exit_code = cJSON_IsNumber(j_exit_code) ? j_exit_code->valueint : -1;

  LOG_INFO("Output Tray: task %s result from worker %d status=%s", task_id_str,
           worker_id, status_str);

  drd_set_worker_status(worker_id, WORKER_IDLE, NULL);
  Worker *w = drd_find_worker(worker_id);
  if (w)
    w->tasks_completed++;

  if (strcmp(status_str, "completed") == 0 && exit_code == 0) {
    notify_admin_task_completed(task_id_str, worker_id, exec_time, output_file,
                                storage_id, model_path, logs_path);
  } else {
    fds_handle_failure(worker_id, FAILURE_TASK_ERROR, task_id_str);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
 * NOTIFY ADMIN
 * ═══════════════════════════════════════════════════════════════════════════
 */
void notify_admin_task_completed(const char *task_id, int worker_id,
                                 double exec_time, const char *output_file,
                                 const char *storage_id, const char *model_path,
                                 const char *logs_path) {
  pthread_mutex_lock(&admin_socket_mutex);
  if (admin_socket_fd < 0) {
    pthread_mutex_unlock(&admin_socket_mutex);
    return;
  }
  cJSON *msg = cJSON_CreateObject();
  cJSON_AddStringToObject(msg, "type", "TASK_COMPLETED");
  cJSON_AddStringToObject(msg, "task_id", task_id);
  cJSON_AddNumberToObject(msg, "worker_id", worker_id);
  cJSON_AddNumberToObject(msg, "execution_time", exec_time);
  cJSON_AddStringToObject(msg, "output_file", output_file ? output_file : "");
  cJSON_AddStringToObject(msg, "model_path", model_path ? model_path : "");
  cJSON_AddStringToObject(msg, "logs_path", logs_path ? logs_path : "");
  cJSON_AddStringToObject(msg, "storage_id", storage_id ? storage_id : "");

  char *json_str = cJSON_PrintUnformatted(msg);
  cJSON_Delete(msg);
  send_message(admin_socket_fd, json_str);
  free(json_str);
  pthread_mutex_unlock(&admin_socket_mutex);
  LOG_INFO("CDN: notified Admin — task %s COMPLETED", task_id);
}

void notify_admin_task_failed(const char *task_id, const char *reason) {
  pthread_mutex_lock(&admin_socket_mutex);
  if (admin_socket_fd < 0) {
    pthread_mutex_unlock(&admin_socket_mutex);
    return;
  }
  cJSON *msg = cJSON_CreateObject();
  cJSON_AddStringToObject(msg, "type", "TASK_FAILED");
  cJSON_AddStringToObject(msg, "task_id", task_id);
  cJSON_AddStringToObject(msg, "reason", reason);

  char *json_str = cJSON_PrintUnformatted(msg);
  cJSON_Delete(msg);
  send_message(admin_socket_fd, json_str);
  free(json_str);
  pthread_mutex_unlock(&admin_socket_mutex);
  LOG_WARN("CDN: notified Admin — task %s FAILED", task_id);
}

void notify_admin_worker_update(Worker *w) {
  pthread_mutex_lock(&admin_socket_mutex);
  if (admin_socket_fd < 0) {
    pthread_mutex_unlock(&admin_socket_mutex);
    return;
  }
  cJSON *msg = cJSON_CreateObject();
  cJSON_AddStringToObject(msg, "type", "WORKER_UPDATE");
  cJSON_AddNumberToObject(msg, "worker_id", w->worker_id);
  cJSON_AddStringToObject(msg, "hostname", w->hostname);
  cJSON_AddStringToObject(msg, "ip_address", w->ip_addr);

  const char *status_str = "idle";
  if (w->status == WORKER_BUSY)
    status_str = "executing";
  else if (w->status == WORKER_OFFLINE)
    status_str = "offline";
  else if (w->status == WORKER_UNREACHABLE)
    status_str = "unreachable";

  cJSON_AddStringToObject(msg, "status", status_str);
  cJSON_AddStringToObject(msg, "current_task_id", w->current_task_id);
  cJSON_AddNumberToObject(msg, "cpu_usage", w->cpu_usage_percent);
  cJSON_AddNumberToObject(msg, "memory_used", w->memory_used_mb);

  char *json_str = cJSON_PrintUnformatted(msg);
  cJSON_Delete(msg);
  send_message(admin_socket_fd, json_str);
  free(json_str);
  pthread_mutex_unlock(&admin_socket_mutex);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * FDS (String ID update)
 * ═══════════════════════════════════════════════════════════════════════════
 */
void fds_handle_failure(int worker_id, FailureType type, const char *task_id) {
  LOG_WARN("FDS: failure detected worker=%d task=%s", worker_id,
           task_id ? task_id : "none");

  if (type == FAILURE_WORKER_CRASH || type == FAILURE_WORKER_OFFLINE)
    drd_set_worker_status(worker_id, WORKER_OFFLINE, NULL);

  if (!task_id || strlen(task_id) == 0)
    return;

  Task *t = calloc(1, sizeof(Task));
  if (!t)
    return;
  strncpy(t->task_id, task_id, sizeof(t->task_id) - 1);
  t->status = TASK_QUEUED;
  t->submitted_at = time(NULL);
  t->priority = 3;
  // Stub path reconstruction
  snprintf(t->file_path, sizeof(t->file_path), "/mnt/shared/tasks/%s.py",
           task_id);
  t->max_execution_time = 3600;

  // We can't track retry count easily if we strictly use fire-and-forget.
  // Assuming 0 for now.

  qm_enqueue(t);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * LST
 * ═══════════════════════════════════════════════════════════════════════════
 */
void *lst_monitor_heartbeats(void *arg) {
  (void)arg;
  while (1) {
    check_worker_health();
    sleep(5);
  }
  return NULL;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * HANDLERS
 * ═══════════════════════════════════════════════════════════════════════════
 */
void *handle_admin_connection(void *arg) {
  int sockfd = *(int *)arg;
  free(arg);
  LOG_INFO("DEBUG: handle_admin_connection starting for fd %d", sockfd);
  pthread_mutex_lock(&admin_socket_mutex);
  admin_socket_fd = sockfd;
  pthread_mutex_unlock(&admin_socket_mutex);
  LOG_INFO("CDN: Admin connected (fd=%d)", sockfd);

  while (1) {
    char *raw = recv_message(sockfd);
    if (!raw)
      break;
    cJSON *msg = cJSON_Parse(raw);
    free(raw);
    if (!msg)
      continue;

    cJSON *j_type = cJSON_GetObjectItem(msg, "type");
    if (cJSON_IsString(j_type)) {
      if (strcmp(j_type->valuestring, "NEW_TASK") == 0)
        task_tray_process_new_task(msg);
      else if (strcmp(j_type->valuestring, "CANCEL_TASK") == 0) {
        // Cancel logic adapted for string ID
        cJSON *j_tid = cJSON_GetObjectItem(msg, "task_id");
        if (cJSON_IsString(j_tid))
          qm_remove_by_id(j_tid->valuestring);
      }
    }
    cJSON_Delete(msg);
  }
  pthread_mutex_lock(&admin_socket_mutex);
  close(admin_socket_fd);
  admin_socket_fd = -1;
  pthread_mutex_unlock(&admin_socket_mutex);
  return NULL;
}

void *handle_worker_connection(void *arg) {
  /* Raw debug — first thing, before anything can crash */
  char _dbg[128];
  int _fd = *(int *)arg;
  snprintf(_dbg, sizeof(_dbg), "[WORKER_HANDLER] Thread started for fd=%d\n", _fd);
  write(STDERR_FILENO, _dbg, strlen(_dbg));

  int sockfd = _fd;
  free(arg);
  struct sockaddr_in peer;
  socklen_t len = sizeof(peer);
  getpeername(sockfd, (struct sockaddr *)&peer, &len);
  char ip[INET_ADDRSTRLEN];
  inet_ntop(AF_INET, &peer.sin_addr, ip, sizeof(ip));

  snprintf(_dbg, sizeof(_dbg), "[WORKER_HANDLER] Worker IP=%s fd=%d\n", ip, sockfd);
  write(STDERR_FILENO, _dbg, strlen(_dbg));

  LOG_INFO("CDN: worker connected %s (fd=%d)", ip, sockfd);
  Worker *w = NULL;

  while (1) {
    char *raw = recv_message(sockfd);
    if (!raw) {
      LOG_WARN("CDN: worker %s (fd=%d) recv failed — connection lost",
               ip, sockfd);
      if (w)
        drd_remove_worker(w->worker_id);
      break;
    }
    cJSON *msg = cJSON_Parse(raw);
    free(raw);
    if (!msg)
      continue;

    cJSON *j_type = cJSON_GetObjectItem(msg, "type");
    if (cJSON_IsString(j_type)) {
      const char *t = j_type->valuestring;
      if (strcmp(t, "REGISTER") == 0) {
        cJSON *j_hostname = cJSON_GetObjectItem(msg, "hostname");
        const char *host_str = (j_hostname && cJSON_IsString(j_hostname))
                                   ? j_hostname->valuestring
                                   : "worker";
        w = drd_register_worker(sockfd, host_str, ip);

        if (!w) {
          LOG_ERROR("CDN: failed to register worker from %s (fd=%d)", ip, sockfd);
          cJSON_Delete(msg);
          break;  // Exit the loop → closes connection
        }

        // Parse capabilities
        cJSON *cap = cJSON_GetObjectItem(msg, "capabilities");
        if (cap) {
          w->has_gpu = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_gpu"));
          w->has_cuda = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_cuda"));
          w->has_python =
              cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_python"));
          w->has_java =
              cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_java"));

          cJSON *j_gname = cJSON_GetObjectItem(cap, "gpu_name");
          if (cJSON_IsString(j_gname))
            strncpy(w->gpu_name, j_gname->valuestring,
                    sizeof(w->gpu_name) - 1);

          cJSON *j_gmem = cJSON_GetObjectItem(cap, "gpu_memory_mb");
          if (cJSON_IsNumber(j_gmem))
            w->gpu_memory_mb = j_gmem->valueint;

          LOG_INFO("Worker %d registered (GPU: %s, Mem: %dMB)", w->worker_id,
                   w->has_gpu ? "Yes" : "No", w->gpu_memory_mb);
        }

        // Send ACK
        pthread_mutex_lock(&w->socket_mutex);
        cJSON *ack = cJSON_CreateObject();
        cJSON_AddStringToObject(ack, "type", "REGISTER_ACK");
        cJSON_AddNumberToObject(ack, "worker_id", w->worker_id);
        char *s = cJSON_PrintUnformatted(ack);
        send_message(sockfd, s);
        free(s);
        cJSON_Delete(ack);
        pthread_mutex_unlock(&w->socket_mutex);
        LOG_INFO("CDN: sent REGISTER_ACK to worker %d (fd=%d)", w->worker_id, sockfd);
      } else if (strcmp(t, "HEARTBEAT") == 0) {
        if (w) {
          cJSON *j_cpu = cJSON_GetObjectItem(msg, "cpu_usage_percent");
          cJSON *j_mem = cJSON_GetObjectItem(msg, "memory_used_mb");
          float cpu = cJSON_IsNumber(j_cpu) ? (float)j_cpu->valuedouble : 0;
          int mem = cJSON_IsNumber(j_mem) ? j_mem->valueint : 0;
          drd_update_heartbeat(w->worker_id, cpu, mem, "idle");
        }
      } else if (strcmp(t, "TASK_RESULT") == 0) {
        if (w)
          output_tray_process_result(msg, w->worker_id);
      }
    }
    cJSON_Delete(msg);
  }
  return NULL;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * DISPATCHER — unified handler for single-port mode
 * Reads the first message to determine if this is an admin or worker connection.
 * ═══════════════════════════════════════════════════════════════════════════
 */
void *dispatch_connection(void *arg) {
  int sockfd = *(int *)arg;
  free(arg);

  char _dbg[128];
  snprintf(_dbg, sizeof(_dbg), "[DISPATCH] New connection fd=%d, reading first message...\n", sockfd);
  write(STDERR_FILENO, _dbg, strlen(_dbg));

  /* Read the first message to determine connection type */
  char *raw = recv_message(sockfd);
  if (!raw) {
    snprintf(_dbg, sizeof(_dbg), "[DISPATCH] fd=%d recv failed, closing\n", sockfd);
    write(STDERR_FILENO, _dbg, strlen(_dbg));
    close(sockfd);
    return NULL;
  }

  cJSON *first_msg = cJSON_Parse(raw);
  free(raw);
  if (!first_msg) {
    close(sockfd);
    return NULL;
  }

  cJSON *j_type = cJSON_GetObjectItem(first_msg, "type");
  int is_worker = cJSON_IsString(j_type) && strcmp(j_type->valuestring, "REGISTER") == 0;

  if (is_worker) {
    /*  ── Worker path ─────────────────────────────────────────── */
    snprintf(_dbg, sizeof(_dbg), "[DISPATCH] fd=%d is WORKER (REGISTER)\n", sockfd);
    write(STDERR_FILENO, _dbg, strlen(_dbg));

    struct sockaddr_in peer;
    socklen_t plen = sizeof(peer);
    getpeername(sockfd, (struct sockaddr *)&peer, &plen);
    char ip[INET_ADDRSTRLEN];
    inet_ntop(AF_INET, &peer.sin_addr, ip, sizeof(ip));

    LOG_INFO("CDN: worker connected %s (fd=%d)", ip, sockfd);

    /* Process the REGISTER we already read */
    cJSON *j_hostname = cJSON_GetObjectItem(first_msg, "hostname");
    const char *host_str = (j_hostname && cJSON_IsString(j_hostname))
                               ? j_hostname->valuestring
                               : "worker";
    Worker *w = drd_register_worker(sockfd, host_str, ip);
    if (!w) {
      LOG_ERROR("CDN: failed to register worker from %s (fd=%d)", ip, sockfd);
      cJSON_Delete(first_msg);
      close(sockfd);
      return NULL;
    }

    /* Parse capabilities from the REGISTER message */
    cJSON *cap = cJSON_GetObjectItem(first_msg, "capabilities");
    if (cap) {
      w->has_gpu = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_gpu"));
      w->has_cuda = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_cuda"));
      w->has_python = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_python"));
      w->has_java = cJSON_IsTrue(cJSON_GetObjectItem(cap, "has_java"));
      cJSON *j_gname = cJSON_GetObjectItem(cap, "gpu_name");
      if (cJSON_IsString(j_gname))
        strncpy(w->gpu_name, j_gname->valuestring, sizeof(w->gpu_name) - 1);
      cJSON *j_gmem = cJSON_GetObjectItem(cap, "gpu_memory_mb");
      if (cJSON_IsNumber(j_gmem))
        w->gpu_memory_mb = j_gmem->valueint;
      LOG_INFO("Worker %d registered (GPU: %s, Mem: %dMB)", w->worker_id,
               w->has_gpu ? "Yes" : "No", w->gpu_memory_mb);
    }
    cJSON_Delete(first_msg);

    /* Send REGISTER_ACK */
    pthread_mutex_lock(&w->socket_mutex);
    cJSON *ack = cJSON_CreateObject();
    cJSON_AddStringToObject(ack, "type", "REGISTER_ACK");
    cJSON_AddNumberToObject(ack, "worker_id", w->worker_id);
    char *s = cJSON_PrintUnformatted(ack);
    send_message(sockfd, s);
    free(s);
    cJSON_Delete(ack);
    pthread_mutex_unlock(&w->socket_mutex);
    LOG_INFO("CDN: sent REGISTER_ACK to worker %d (fd=%d)", w->worker_id, sockfd);

    /* Enter worker message loop (HEARTBEAT, TASK_RESULT, etc.) */
    while (1) {
      char *raw2 = recv_message(sockfd);
      if (!raw2) {
        LOG_WARN("CDN: worker %s (fd=%d) connection lost", ip, sockfd);
        drd_remove_worker(w->worker_id);
        break;
      }
      cJSON *msg = cJSON_Parse(raw2);
      free(raw2);
      if (!msg)
        continue;
      cJSON *mt = cJSON_GetObjectItem(msg, "type");
      if (cJSON_IsString(mt)) {
        const char *t = mt->valuestring;
        if (strcmp(t, "HEARTBEAT") == 0) {
          cJSON *j_cpu = cJSON_GetObjectItem(msg, "cpu_usage_percent");
          cJSON *j_mem = cJSON_GetObjectItem(msg, "memory_used_mb");
          float cpu = cJSON_IsNumber(j_cpu) ? (float)j_cpu->valuedouble : 0;
          int mem = cJSON_IsNumber(j_mem) ? j_mem->valueint : 0;
          drd_update_heartbeat(w->worker_id, cpu, mem, "idle");
        } else if (strcmp(t, "TASK_RESULT") == 0) {
          output_tray_process_result(msg, w->worker_id);
        }
      }
      cJSON_Delete(msg);
    }

  } else {
    /*  ── Admin path ──────────────────────────────────────────── */
    snprintf(_dbg, sizeof(_dbg), "[DISPATCH] fd=%d is ADMIN\n", sockfd);
    write(STDERR_FILENO, _dbg, strlen(_dbg));

    LOG_INFO("CDN: Admin connected (fd=%d)", sockfd);
    pthread_mutex_lock(&admin_socket_mutex);
    admin_socket_fd = sockfd;
    pthread_mutex_unlock(&admin_socket_mutex);

    /* Process the first message we already read */
    if (cJSON_IsString(j_type)) {
      if (strcmp(j_type->valuestring, "NEW_TASK") == 0)
        task_tray_process_new_task(first_msg);
      else if (strcmp(j_type->valuestring, "CANCEL_TASK") == 0) {
        cJSON *j_tid = cJSON_GetObjectItem(first_msg, "task_id");
        if (cJSON_IsString(j_tid))
          qm_remove_by_id(j_tid->valuestring);
      }
    }
    cJSON_Delete(first_msg);

    /* Enter admin message loop */
    while (1) {
      char *raw2 = recv_message(sockfd);
      if (!raw2)
        break;
      cJSON *msg = cJSON_Parse(raw2);
      free(raw2);
      if (!msg)
        continue;
      cJSON *mt = cJSON_GetObjectItem(msg, "type");
      if (cJSON_IsString(mt)) {
        if (strcmp(mt->valuestring, "NEW_TASK") == 0)
          task_tray_process_new_task(msg);
        else if (strcmp(mt->valuestring, "CANCEL_TASK") == 0) {
          cJSON *j_tid = cJSON_GetObjectItem(msg, "task_id");
          if (cJSON_IsString(j_tid))
            qm_remove_by_id(j_tid->valuestring);
        }
      }
      cJSON_Delete(msg);
    }
    pthread_mutex_lock(&admin_socket_mutex);
    close(admin_socket_fd);
    admin_socket_fd = -1;
    pthread_mutex_unlock(&admin_socket_mutex);
  }

  return NULL;
}
