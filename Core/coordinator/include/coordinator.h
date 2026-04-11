/*
 * coordinator.h
 * Campus Distributed Computing System — Technical Overviewer Node
 * Master header: all structs, enums, constants, and function prototypes.
 */

#ifndef COORDINATOR_H
#define COORDINATOR_H

#include <arpa/inet.h>
#include <cjson/cJSON.h>
#include <errno.h>
#include <netinet/in.h>
#include <pthread.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

/* ── Ports ──────────────────────────────────────────────────────────────── */
#define ADMIN_PORT 5000
#define WORKER_PORT 5001

/* ── Tunables ───────────────────────────────────────────────────────────── */
#define MAX_WORKERS 16
#define MAX_QUEUE_SIZE 256
#define HEARTBEAT_TIMEOUT_SEC 30
#define SCHEDULING_INTERVAL 1 // Used for sleep in main loop
#define MAX_TASK_RETRIES 2
#define PASSKEY_LEN 32
#define LOG_FILE "coordinator.log"
#define SHARED_TASKS_DIR "/mnt/shared/tasks"
#define SHARED_RESULTS_DIR "/mnt/shared/results"

/* ── Enumerations ───────────────────────────────────────────────────────── */
typedef enum {
  TASK_QUEUED = 0,
  TASK_ASSIGNED,
  TASK_RUNNING,
  TASK_COMPLETED,
  TASK_FAILED,
  TASK_TIMEOUT
} TaskStatus;

typedef enum {
  WORKER_IDLE = 0,
  WORKER_BUSY,
  WORKER_OFFLINE,
  WORKER_UNREACHABLE
} WorkerStatus;

typedef enum {
  FAILURE_NONE = 0,
  FAILURE_WORKER_CRASH,
  FAILURE_TASK_TIMEOUT,
  FAILURE_WORKER_OFFLINE,
  FAILURE_TASK_ERROR
} FailureType;

/* ── Task Record ────────────────────────────────────────────────────────── */
typedef struct Task {
  char task_id[64];   /* Changed to string to match Bridge/Worker */
  char task_type[32]; /* python, ml_training, etc. */
  char file_path[512];
  char file_url[2048];         /* URL for distributed download */
  char upload_url[2048];       /* URL for result upload */
  char dataset_url[2048];      /* URL for large dataset */
  char requirements_url[2048]; /* URL for requirements.txt */
  char output_path[512];
  int priority; /* 1=low 2=normal 3=high/professor     */
  int cpu_cores;
  int memory_mb;
  int requires_gpu;
  int gpu_memory_mb;
  int checkpoint_interval;
  int max_execution_time; /* seconds; 0 = unlimited              */
  TaskStatus status;
  int assigned_worker_id; /* -1 = unassigned                     */
  int retry_count;
  char passkey[PASSKEY_LEN + 1];
  time_t submitted_at;
  time_t assigned_at;
  double execution_time;
  struct Task *next;
} Task;

/* ── Worker Record (DRD) ────────────────────────────────────────────────── */
typedef struct Worker {
  int worker_id;
  char hostname[128];
  char ip_addr[INET_ADDRSTRLEN];
  int socket_fd;
  WorkerStatus status;
  time_t last_heartbeat;
  float cpu_usage_percent;
  int memory_used_mb;
  char current_task_id[64]; /* Empty string if idle */
  int tasks_completed;
  int tasks_failed;
  int has_python;
  int has_java;
  int has_gpu;
  char gpu_name[256];
  int gpu_memory_mb;
  int has_cuda;
  pthread_mutex_t socket_mutex;
  struct Worker *next;
} Worker;

/* ── Worker Registry Struct (for User's logic compatibility) ────────────────
 */
typedef struct {
  Worker *head;
  int count;
  int next_worker_id;
} WorkerRegistry;

/* ── Global State (defined in coordinator.c) ────────────────────────────── */
extern Task *task_queue;
extern int task_queue_size;
extern pthread_mutex_t queue_mutex;

extern Worker *worker_list;
extern int worker_count;
extern pthread_mutex_t worker_mutex;

extern int admin_socket_fd;
extern pthread_mutex_t admin_socket_mutex;

/* ── Logging ────────────────────────────────────────────────────────────── */
#define LOG_INFO(fmt, ...) log_message("INFO", fmt, ##__VA_ARGS__)
#define LOG_WARN(fmt, ...) log_message("WARN", fmt, ##__VA_ARGS__)
#define LOG_ERROR(fmt, ...) log_message("ERROR", fmt, ##__VA_ARGS__)
void log_message(const char *level, const char *fmt, ...);

/* ── Prototypes ─────────────────────────────────────────────────────────── */
/* network.c */
int send_message(int sockfd, const char *json_str);
char *recv_message(int sockfd);
int create_tcp_server(int port);
void generate_passkey(char *out, int len);

/* queue.c */
void qm_enqueue(Task *t);
Task *qm_dequeue_by_priority(void);
Task *qm_find_by_id(const char *task_id);
void qm_remove_by_id(const char *task_id);
int qm_size(void);
void qm_print_state(void);
/* User's queue helper for process_task_assignments */
Task *queue_peek(Task **queue); // Actually we can use task_queue directly
Task *queue_dequeue(Task **queue);

/* worker_registry.c */
Worker *drd_register_worker(int sockfd, const char *hostname, const char *ip);
Worker *drd_find_worker(int worker_id);
Worker *drd_find_idle_worker(void);
void drd_remove_worker(int worker_id);
void drd_update_heartbeat(int worker_id, float cpu, int mem_mb,
                          const char *status_str);
void drd_set_worker_status(int worker_id, WorkerStatus s, const char *task_id);
void drd_print_state(void);
void check_worker_health(void);

/* task_assignment.c */
void process_task_assignments(void);
int tams_assign_task(Task *t, Worker *w);
Worker *lb_select_worker(Task *t);

/* coordinator.c */
void *handle_admin_connection(void *arg);
void *handle_worker_connection(void *arg);
void *dispatch_connection(void *arg);
void *lst_monitor_heartbeats(void *arg);
void fds_handle_failure(int worker_id, FailureType type, const char *task_id);
void output_tray_process_result(cJSON *msg, int worker_id);
void notify_admin_task_completed(const char *task_id, int worker_id,
                                 double exec_time, const char *output_file,
                                 const char *storage_id, const char *model_path,
                                 const char *logs_path);
void notify_admin_task_failed(const char *task_id, const char *reason);
void notify_admin_worker_update(Worker *w);

#endif /* COORDINATOR_H */