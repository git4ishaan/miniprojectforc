/*
 * queue.c
 * QM — Queue Manager subsystem
 */

#include "../include/coordinator.h"

#define STARVATION_THRESHOLD_SEC 60
#define QUEUE_PRIORITY_HIGH 10

void qm_enqueue(Task *t) {
  if (!t)
    return;

  pthread_mutex_lock(&queue_mutex);

  if (task_queue_size >= MAX_QUEUE_SIZE) {
    LOG_WARN("QM: queue full (%d tasks), dropping task %s", MAX_QUEUE_SIZE,
             t->task_id);
    pthread_mutex_unlock(&queue_mutex);
    return;
  }

  t->next = NULL;

  if (!task_queue) {
    task_queue = t;
    task_queue_size++;
    pthread_mutex_unlock(&queue_mutex);
    LOG_INFO("QM: enqueued task %s (priority=%d, queue_size=%d)", t->task_id,
             t->priority, task_queue_size);
    return;
  }

  Task *prev = NULL, *cur = task_queue;
  while (cur && cur->priority >= t->priority) {
    prev = cur;
    cur = cur->next;
  }

  t->next = cur;
  if (prev)
    prev->next = t;
  else
    task_queue = t;

  task_queue_size++;
  LOG_INFO("QM: enqueued task %s (priority=%d, queue_size=%d)", t->task_id,
           t->priority, task_queue_size);

  pthread_mutex_unlock(&queue_mutex);
}

Task *qm_dequeue_by_priority(void) {
  pthread_mutex_lock(&queue_mutex);

  if (!task_queue) {
    pthread_mutex_unlock(&queue_mutex);
    return NULL;
  }

  time_t now = time(NULL);
  Task *cur = task_queue;
  while (cur) {
    if (cur->priority < QUEUE_PRIORITY_HIGH &&
        difftime(now, cur->submitted_at) > STARVATION_THRESHOLD_SEC) {
      LOG_INFO("QM: promoting task %s from priority %d to %d", cur->task_id,
               cur->priority, cur->priority + 1);
      cur->priority++;
    }
    cur = cur->next;
  }

  Task *t = task_queue;
  task_queue = task_queue->next;
  t->next = NULL;
  task_queue_size--;

  pthread_mutex_unlock(&queue_mutex);
  return t;
}

Task *qm_find_by_id(const char *task_id) {
  pthread_mutex_lock(&queue_mutex);
  Task *cur = task_queue;
  while (cur) {
    if (strcmp(cur->task_id, task_id) == 0) {
      pthread_mutex_unlock(&queue_mutex);
      return cur;
    }
    cur = cur->next;
  }
  pthread_mutex_unlock(&queue_mutex);
  return NULL;
}

void qm_remove_by_id(const char *task_id) {
  pthread_mutex_lock(&queue_mutex);

  Task *prev = NULL, *cur = task_queue;
  while (cur) {
    if (strcmp(cur->task_id, task_id) == 0) {
      if (prev)
        prev->next = cur->next;
      else
        task_queue = cur->next;
      task_queue_size--;
      free(cur);
      LOG_INFO("QM: removed task %s from queue", task_id);
      pthread_mutex_unlock(&queue_mutex);
      return;
    }
    prev = cur;
    cur = cur->next;
  }

  pthread_mutex_unlock(&queue_mutex);
  LOG_WARN("QM: task %s not found in queue (remove_by_id)", task_id);
}

int qm_size(void) {
  pthread_mutex_lock(&queue_mutex);
  int s = task_queue_size;
  pthread_mutex_unlock(&queue_mutex);
  return s;
}

void qm_print_state(void) {
  pthread_mutex_lock(&queue_mutex);
  printf("[QM] Queue size: %d\n", task_queue_size);
  Task *cur = task_queue;
  int i = 0;
  while (cur) {
    printf("  [%d] task_id=%s priority=%d status=%d\n", i++, cur->task_id,
           cur->priority, cur->status);
    cur = cur->next;
  }
  pthread_mutex_unlock(&queue_mutex);
}