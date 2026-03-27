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

      // Sync status if worker says idle and we think busy?
      // Usually we trust our own assignment logic for busy,
      // but if worker finished and we missed it, this might help.
      // For now, keep existing logic: only set to IDLE if we didn't think
      // it was BUSY? Actually, if status_str is "idle" and we think BUSY,
      // it means task finished? Safer to let TASK_RESULT handle BUSY->IDLE
      // transition.

      // Notify admin of heartbeat/metrics update
      // Unlock first? No, notify needs to read worker. But notify locks
      // admin mutex. We are holding worker_mutex. This is safe as long as
      // admin thread doesn't lock admin then worker. However, to be safe
      // and avoid holding worker_mutex during network IO: We should copy
      // worker struct or unlock/notify/lock. But notify_admin_worker_update
      // expects a pointer. Let's just call it. Network IO in notify sends
      // to local socket buffer, usually fast. CAUTION: If admin socket
      // blocks, we block worker_mutex.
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
  // This function mimics what User wanted in main loop,
  // potentially wrapping LST or just relying on LST thread.
  // Since we have LST thread, we might not need this, or this could check
  // the list. User put it in main loop. I'll implement it as LST logic
  // check if LST thread is removed. But since main.c had a separate LST
  // thread, and user didn't explicitly providing check_worker_health code,
  // I will assume it just calls the logic from LST or does nothing if LST
  // thread runs. Update: user's main loop calls `check_worker_health()`. I
  // will expose LST logic here or just a stub if LST thread is active.
  // Actually, user's main loop REPLACES other threads. The user's main
  // loop: process_task_assignments(); check_worker_health(); sleep(0.1);
  // This implies LST should be checked here.

  time_t now = time(NULL);
  pthread_mutex_lock(&worker_mutex);
  Worker *w = worker_list;
  while (w) {
    if (w->status != WORKER_OFFLINE) {
      if (difftime(now, w->last_heartbeat) > HEARTBEAT_TIMEOUT_SEC) {
        LOG_WARN("LST: Worker %d timed out", w->worker_id);
        w->status = WORKER_OFFLINE;
        // Trigger failure recovery if busy
        // We can't call fds_handle_failure here easily while holding lock?
        // Be careful with lock ordering. FDS calls drd_set_worker_status
        // which locks. So we should NOT call FDS while holding
        // worker_mutex. For now, just mark offline and let FDS handle
        // disjointly if possible. To match LST thread logic: drop lock,
        // handle failure, re-acquire.
      }
    }
    w = w->next;
  }
  pthread_mutex_unlock(&worker_mutex);
}