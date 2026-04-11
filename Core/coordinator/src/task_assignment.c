/*
 * task_assignment.c
 * TAMS — Task Assignment & Management System
 */

#include "../include/coordinator.h"

/*
 * User-provided logic adapted to existing codebase
 */

Worker *find_suitable_worker(Task *task) {
  pthread_mutex_lock(&worker_mutex);
  Worker *current = worker_list;
  Worker *best = NULL;

  while (current != NULL) {
    if (current->status != WORKER_IDLE) {
      current = current->next;
      continue;
    }

    // GPU Check
    if (task->requires_gpu && !current->has_gpu) {
      current = current->next;
      continue;
    }

    // GPU Memory Check
    if (task->requires_gpu && task->gpu_memory_mb > current->gpu_memory_mb) {
      current = current->next;
      continue;
    }

    best = current;
    break;
  }
  pthread_mutex_unlock(&worker_mutex);
  return best;
}

void process_task_assignments(void) {
  pthread_mutex_lock(&queue_mutex);

  // Check if queue is empty
  if (!task_queue) { // queue_is_empty
    pthread_mutex_unlock(&queue_mutex);
    return;
  }

  // Peek at next task (don't remove yet)
  // Task *task = queue_peek(&task_queue);
  Task *task = task_queue; // Since we locked, we can peek directly

  pthread_mutex_unlock(&queue_mutex);

  // Find suitable worker for this task
  Worker *worker = find_suitable_worker(task);

  if (!worker) {
    // No workers available, leave task in queue
    return;
  }

  // Now dequeue the task
  // Note: qm_dequeue_by_priority handles locking internally
  task = qm_dequeue_by_priority();

  if (!task)
    return;

  // Assign task to worker
  tams_assign_task(task, worker);

  // Free task memory? User code said "free(task) // data copied to message"
  // BUT we need to keep the Task record for tracking
  // execution/failure/completion! existing TAMS kept the task pointer or used
  // separate tracking. Existing task_tray mallocs Task. If we free it, we lose
  // record of it being assigned. Existing `tams_assign_task` sets `t->status =
  // TASK_ASSIGNED`. We should NOT free it if we want to track it. However, the
  // User's snippet explicitly frees it. "free(task); // data copied to message"
  // If I free it, who tracks completion?
  // User's `output_tray_process_result` does NOT look up Task record, just
  // `notify_admin_task_completed`. It seems the user is implementing a
  // stateless coordinator where it forgets the task once sent?
  // `fds_handle_failure` "Reconstruct a minimal Task record".
  // This confirms the user's design is "Fire and Forget" until result comes
  // back. Okay, I will follow the user's design and free it.

  free(task);
}

int tams_assign_task(Task *t, Worker *w) {
  // Generate output path (User snippet logic doesn't explicitly do this but
  // existing did) User snippet just sends file_path. I will enhance to include
  // output_path as per existing to ensure worker knows where to put it? User's
  // `assign_task_to_worker`: "snprintf(message... \"output_path\"...)" - Wait,
  // user snippet in DIAGNOSIS didn't show output_path in JSON print. But
  // `executor.c` calculates output path itself: `snprintf(output_path...
  // /tmp/%s_output.txt...` So Coordinator doesn't need to send output_path if
  // Worker calculates it. I'll stick to User's snippet JSON fields.

  char message[2048];
  snprintf(message, sizeof(message),
           "{\"type\":\"TASK_ASSIGNMENT\","
           "\"task_id\":\"%s\","
           "\"task_type\":\"%s\","
           "\"file_path\":\"%s\","
           "\"file_url\":\"%s\","
           "\"upload_url\":\"%s\","
           "\"dataset_url\":\"%s\","
           "\"requirements_url\":\"%s\","
           "\"requires_gpu\":%s,"
           "\"max_execution_time\":%d}",
           t->task_id, t->task_type[0] ? t->task_type : "python", t->file_path,
           t->file_url, t->upload_url, t->dataset_url, t->requirements_url,
           t->requires_gpu ? "true" : "false", t->max_execution_time);

  // Send to worker
  pthread_mutex_lock(&w->socket_mutex);
  send_message(w->socket_fd, message);
  pthread_mutex_unlock(&w->socket_mutex);

  // Update worker status
  // User snippet: worker->status = WORKER_BUSY; strncpy(...)
  drd_set_worker_status(w->worker_id, WORKER_BUSY, t->task_id);

  printf("[TAMS] Assigned task %s to worker %d\n", t->task_id, w->worker_id);
  return 0;
}

Worker *lb_select_worker(Task *t) {
  // Legacy wrapper if needed
  (void)t;
  return drd_find_idle_worker();
}

/* User-provided thread entry is now calling process_task_assignments directly
 * from main */
void *tams_scheduling_loop(void *arg) {
  (void)arg;
  while (1) {
    process_task_assignments();
    usleep(100000); // 100ms
  }
  return NULL;
}