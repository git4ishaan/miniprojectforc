/*
 * worker_registry.c
 * DRD — Dynamic Records Directory subsystem
 */

#include "../include/coordinator.h"

static int next_worker_id = 1;

Worker *drd_register_worker(int sockfd, const char *hostname, const char *ip) {
  Worker *w = calloc(1, sizeof(Worker));
  if (!w)
    return NULL;

  pthread_mutex_lock(&worker_mutex);

  w->worker_id = next_worker_id++;
  w->socket_fd = sockfd;
  w->status = WORKER_IDLE;
  w->last_heartbeat = time(NULL);
  w->current_task_id[0] = '\0'; // Empty string for idle
  w->has_python = 1;
  w->has_java = 0;
  pthread_mutex_init(&w->socket_mutex, NULL);
  strncpy(w->hostname, hostname, sizeof(w->hostname) - 1);
  strncpy(w->ip_addr, ip, sizeof(w->ip_addr) - 1);

  w->next = worker_list;
  worker_list = w;
  worker_count++;

  pthread_mutex_unlock(&worker_mutex);

  LOG_INFO("DRD: registered worker %d  host=%s  ip=%s  fd=%d", w->worker_id,
           w->hostname, w->ip_addr, w->socket_fd);
  notify_admin_worker_update(w);
  return w;
}

Worker *drd_find_worker(int worker_id) {
  pthread_mutex_lock(&worker_mutex);
  Worker *cur = worker_list;
  while (cur) {
    if (cur->worker_id == worker_id) {
      pthread_mutex_unlock(&worker_mutex);
      return cur;
    }
    cur = cur->next;
  }
  pthread_mutex_unlock(&worker_mutex);
  return NULL;
}

Worker *drd_find_idle_worker(void) {
  pthread_mutex_lock(&worker_mutex);
  Worker *cur = worker_list;
  while (cur) {
    if (cur->status == WORKER_IDLE) {
      pthread_mutex_unlock(&worker_mutex);
      return cur;
    }
    cur = cur->next;
  }
  pthread_mutex_unlock(&worker_mutex);
  return NULL;
}

void drd_remove_worker(int worker_id) {
  pthread_mutex_lock(&worker_mutex);

  Worker *prev = NULL, *cur = worker_list;
  while (cur) {
    if (cur->worker_id == worker_id) {
      if (prev)
        prev->next = cur->next;
      else
        worker_list = cur->next;
      worker_count--;
      close(cur->socket_fd);
      LOG_INFO("DRD: removed worker %d (host=%s)", cur->worker_id,
               cur->hostname);

      // Notify admin of removal (offline)
      cur->status = WORKER_OFFLINE;
      notify_admin_worker_update(cur);

      pthread_mutex_destroy(&cur->socket_mutex);
      free(cur);
      pthread_mutex_unlock(&worker_mutex);
      return;
    }
    prev = cur;
    cur = cur->next;
  }

  pthread_mutex_unlock(&worker_mutex);
  LOG_WARN("DRD: worker %d not found for removal", worker_id);
}

void drd_update_heartbeat(int worker_id, float cpu, int mem_mb,
                          const char *status_str) {
  pthread_mutex_lock(&worker_mutex);

  Worker *w = worker_list;
  while (w) {
    if (w->worker_id == worker_id) {
      w->last_heartbeat = time(NULL);
      w->cpu_usage_percent = cpu;
      w->memory_used_mb = mem_mb;

      // If worker was marked OFFLINE but heartbeat arrived, it's alive
      if (w->status == WORKER_OFFLINE || w->status == WORKER_UNREACHABLE) {
        LOG_INFO("DRD: worker %d recovered (was offline, heartbeat received)",
                 worker_id);
        w->status = WORKER_IDLE;
      }

      notify_admin_worker_update(w);

      pthread_mutex_unlock(&worker_mutex);
      return;
    }
    w = w->next;
  }

  pthread_mutex_unlock(&worker_mutex);
}

void drd_set_worker_status(int worker_id, WorkerStatus s, const char *task_id) {
  pthread_mutex_lock(&worker_mutex);

  Worker *w = worker_list;
  while (w) {
    if (w->worker_id == worker_id) {
      w->status = s;
      if (task_id && strlen(task_id) > 0)
        strncpy(w->current_task_id, task_id, sizeof(w->current_task_id) - 1);
      else
        w->current_task_id[0] = '\0';

      notify_admin_worker_update(w);

      pthread_mutex_unlock(&worker_mutex);
      return;
    }
    w = w->next;
  }

  pthread_mutex_unlock(&worker_mutex);
}

void drd_print_state(void) {
  pthread_mutex_lock(&worker_mutex);
  printf("[DRD] Workers registered: %d\n", worker_count);
  Worker *w = worker_list;
  while (w) {
    const char *status_str[] = {"IDLE", "BUSY", "OFFLINE", "UNREACHABLE"};
    printf("  worker_id=%d  host=%-20s  status=%-12s  task=%s  cpu=%.1f%%\n",
           w->worker_id, w->hostname, status_str[w->status], w->current_task_id,
           w->cpu_usage_percent);
    w = w->next;
  }
  pthread_mutex_unlock(&worker_mutex);
}

void check_worker_health(void) {
  time_t now = time(NULL);
  pthread_mutex_lock(&worker_mutex);
  Worker *w = worker_list;
  while (w) {
    if (w->status != WORKER_OFFLINE) {
      if (difftime(now, w->last_heartbeat) > HEARTBEAT_TIMEOUT_SEC) {
        LOG_WARN("LST: Worker %d timed out (no heartbeat for %ds), closing fd %d",
                 w->worker_id, HEARTBEAT_TIMEOUT_SEC, w->socket_fd);
        w->status = WORKER_OFFLINE;
        // Shutdown the socket to unblock the recv in handle_worker_connection.
        // This causes recv_message to return NULL, which triggers clean removal.
        shutdown(w->socket_fd, SHUT_RDWR);
      }
    }
    w = w->next;
  }
  pthread_mutex_unlock(&worker_mutex);
}